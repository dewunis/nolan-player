use std::{
    path::PathBuf,
    sync::{
        Arc,
        atomic::{AtomicBool, Ordering},
        mpsc::{self, Receiver, SyncSender, TryRecvError, TrySendError},
    },
    thread::{self, JoinHandle},
    time::Duration,
};

use crate::player::mpv::{MpvContext, MpvError, MpvEvent};

use super::{command::PlayerCommand, event::PlayerWorkerEvent};

const COMMAND_QUEUE_SIZE: usize = 32;

const MAX_COMMANDS_PER_ITERATION: usize = 8;

const EVENT_WAIT_TIMEOUT: Duration = Duration::from_millis(50);

pub struct PlayerWorker {
    command_tx: SyncSender<PlayerCommand>,
    shutdown: Arc<AtomicBool>,
    thread: Option<JoinHandle<()>>,
}

impl PlayerWorker {
    pub fn spawn(library_path: PathBuf) -> Result<(Self, Receiver<PlayerWorkerEvent>), String> {
        let (command_tx, command_rx) = mpsc::sync_channel(COMMAND_QUEUE_SIZE);

        let (event_tx, event_rx) = mpsc::channel::<PlayerWorkerEvent>();

        let shutdown = Arc::new(AtomicBool::new(false));

        let worker_shutdown = Arc::clone(&shutdown);

        let thread = thread::Builder::new()
            .name("nolan-player-worker".into())
            .spawn(move || {
                Self::run(library_path, command_rx, event_tx, worker_shutdown);
            })
            .map_err(|error| format!("Impossible de créer le thread du lecteur : {error}"))?;

        let worker = Self {
            command_tx,
            shutdown,
            thread: Some(thread),
        };

        Ok((worker, event_rx))
    }

    pub fn send(&self, command: PlayerCommand) -> Result<(), String> {
        if self.shutdown.load(Ordering::Acquire) {
            return Err("Le lecteur est arrêté.".into());
        }

        self.command_tx
            .try_send(command)
            .map_err(|error| match error {
                TrySendError::Full(_) => "Le lecteur traite trop de commandes.".to_string(),

                TrySendError::Disconnected(_) => "Le lecteur est indisponible.".to_string(),
            })
    }

    fn run(
        library_path: PathBuf,
        command_rx: Receiver<PlayerCommand>,
        event_tx: mpsc::Sender<PlayerWorkerEvent>,
        shutdown: Arc<AtomicBool>,
    ) {
        let mut context = match MpvContext::new(&library_path) {
            Ok(context) => context,

            Err(error) => {
                shutdown.store(true, Ordering::Release);

                let _ = event_tx.send(PlayerWorkerEvent::FatalError {
                    message: error.to_string(),
                });

                let _ = event_tx.send(PlayerWorkerEvent::Stopped);

                return;
            }
        };

        // Register native property observers.
        if let Err(error) = context.observe_default_properties() {
            shutdown.store(true, Ordering::Release);

            let _ = event_tx.send(PlayerWorkerEvent::FatalError {
                message: error.to_string(),
            });

            drop(context);

            let _ = event_tx.send(PlayerWorkerEvent::Stopped);

            return;
        }

        let (api_major, api_minor) = context.api_version();

        if event_tx
            .send(PlayerWorkerEvent::Initialized {
                api_major,
                api_minor,
            })
            .is_err()
        {
            shutdown.store(true, Ordering::Release);

            return;
        }

        'worker: while !shutdown.load(Ordering::Acquire) {
            // Process pending commands.
            for _ in 0..MAX_COMMANDS_PER_ITERATION {
                if shutdown.load(Ordering::Acquire) {
                    break 'worker;
                }

                match command_rx.try_recv() {
                    Ok(command) => {
                        let command_name = command.name().to_string();

                        let result = Self::execute(&context, command);

                        let event = match result {
                            Ok(()) => PlayerWorkerEvent::CommandSucceeded {
                                command: command_name,
                            },

                            Err(error) => PlayerWorkerEvent::CommandFailed {
                                command: command_name,
                                message: error.to_string(),
                            },
                        };

                        if event_tx.send(event).is_err() {
                            break 'worker;
                        }
                    }

                    Err(TryRecvError::Empty) => {
                        break;
                    }

                    Err(TryRecvError::Disconnected) => {
                        break 'worker;
                    }
                }
            }

            // Process native MPV events.
            let event = context.wait_event(EVENT_WAIT_TIMEOUT);

            match event {
                MpvEvent::None => {}

                MpvEvent::Shutdown => {
                    let _ = event_tx.send(PlayerWorkerEvent::Mpv {
                        event: MpvEvent::Shutdown,
                    });

                    break;
                }

                MpvEvent::QueueOverflow => {
                    let _ = event_tx.send(PlayerWorkerEvent::FatalError {
                        message: "La file d'événements MPV est saturée.".into(),
                    });

                    break;
                }

                event => {
                    if event_tx.send(PlayerWorkerEvent::Mpv { event }).is_err() {
                        break;
                    }
                }
            }
        }

        shutdown.store(true, Ordering::Release);

        // Destroy native MPV resources.
        drop(context);

        let _ = event_tx.send(PlayerWorkerEvent::Stopped);
    }

    fn execute(context: &MpvContext, command: PlayerCommand) -> Result<(), MpvError> {
        match command {
            PlayerCommand::Load { url } => {
                context.command(&["set", "pause", "no"])?;

                context.load_file(url.as_str())
            }

            PlayerCommand::Play => context.command(&["set", "pause", "no"]),

            PlayerCommand::Pause => context.command(&["set", "pause", "yes"]),

            PlayerCommand::Stop => context.stop(),

            PlayerCommand::SetVolume { volume } => {
                let volume = volume.min(100).to_string();

                context.command(&["set", "volume", &volume])
            }

            PlayerCommand::SetMute { muted } => {
                context.command(&["set", "mute", if muted { "yes" } else { "no" }])
            }
        }
    }

    pub fn is_running(&self) -> bool {
        !self.shutdown.load(Ordering::Acquire)
            && self
                .thread
                .as_ref()
                .is_some_and(|thread| !thread.is_finished())
    }

    pub fn shutdown(&mut self) -> Result<(), String> {
        self.shutdown.store(true, Ordering::Release);

        if let Some(thread) = self.thread.take() {
            thread
                .join()
                .map_err(|_| "Le thread du lecteur s'est arrêté anormalement.".to_string())?;
        }

        Ok(())
    }
}

impl Drop for PlayerWorker {
    fn drop(&mut self) {
        let _ = self.shutdown();
    }
}

#[cfg(all(test, target_os = "windows", target_arch = "x86_64"))]
mod tests {
    use super::*;

    use std::time::Instant;

    use reqwest::Url;

    use crate::player::mpv::{MpvEndReason, MpvProperty, MpvPropertyValue};

    fn library_path() -> PathBuf {
        PathBuf::from(env!("CARGO_MANIFEST_DIR"))
            .join("vendor")
            .join("libmpv")
            .join("windows")
            .join("x86_64")
            .join("libmpv-2.dll")
    }

    fn start_worker() -> (PlayerWorker, Receiver<PlayerWorkerEvent>) {
        let (worker, events) =
            PlayerWorker::spawn(library_path()).expect("Failed to spawn player worker");

        let event = events
            .recv_timeout(Duration::from_secs(15))
            .expect("Worker initialization timeout");

        match event {
            PlayerWorkerEvent::Initialized {
                api_major,
                api_minor,
            } => {
                println!("[Worker] MPV API: {api_major}.{api_minor}");

                assert_eq!(api_major, 2);
            }

            event => {
                panic!("Unexpected initialization event: {event:?}");
            }
        }

        (worker, events)
    }

    #[test]
    #[ignore = "Requires native libmpv"]
    fn worker_lifecycle() {
        let (mut worker, _events) = start_worker();

        assert!(worker.is_running());

        worker.shutdown().expect("Failed to stop worker");

        assert!(!worker.is_running());

        println!("[Worker] Lifecycle completed successfully.");
    }

    #[test]
    #[ignore = "Requires native libmpv"]
    fn worker_processes_commands() {
        let (mut worker, events) = start_worker();

        worker
            .send(PlayerCommand::SetVolume { volume: 50 })
            .unwrap();

        worker.send(PlayerCommand::SetMute { muted: true }).unwrap();

        let deadline = Instant::now() + Duration::from_secs(10);

        let mut volume_updated = false;
        let mut mute_updated = false;

        while Instant::now() < deadline {
            match events.recv_timeout(Duration::from_millis(250)) {
                Ok(PlayerWorkerEvent::CommandSucceeded { command }) => {
                    println!("[Worker] Command succeeded: {command}");

                    match command.as_str() {
                        "setVolume" => {
                            volume_updated = true;
                        }

                        "setMute" => {
                            mute_updated = true;
                        }

                        _ => {}
                    }

                    if volume_updated && mute_updated {
                        break;
                    }
                }

                Ok(PlayerWorkerEvent::CommandFailed { command, message }) => {
                    panic!("Command {command} failed: {message}");
                }

                Ok(PlayerWorkerEvent::FatalError { message }) => {
                    panic!("Worker failed: {message}");
                }

                Ok(PlayerWorkerEvent::Stopped) => {
                    panic!("Worker stopped unexpectedly");
                }

                Err(mpsc::RecvTimeoutError::Disconnected) => {
                    panic!("Worker disconnected");
                }

                _ => {}
            }
        }

        assert!(volume_updated);
        assert!(mute_updated);

        worker.shutdown().unwrap();
    }

    #[test]
    #[ignore = "Requires libmpv and internet access"]
    fn worker_plays_video() {
        let (mut worker, events) = start_worker();

        let url = Url::parse("https://www.w3schools.com/html/mov_bbb.mp4").unwrap();

        worker
            .send(PlayerCommand::Load { url })
            .expect("Failed to send load command");

        let deadline = Instant::now() + Duration::from_secs(60);

        let mut loaded = false;
        let mut playing = false;
        let mut ended = false;

        while Instant::now() < deadline {
            let event = match events.recv_timeout(Duration::from_millis(250)) {
                Ok(event) => event,

                Err(mpsc::RecvTimeoutError::Timeout) => {
                    continue;
                }

                Err(mpsc::RecvTimeoutError::Disconnected) => {
                    panic!("Worker disconnected");
                }
            };

            if !matches!(
                &event,
                PlayerWorkerEvent::Mpv {
                    event: MpvEvent::PropertyChange {
                        property: MpvProperty::TimePos,
                        ..
                    },
                }
            ) {
                println!("[Worker Event] {event:?}");
            }

            match event {
                PlayerWorkerEvent::Mpv {
                    event: MpvEvent::FileLoaded,
                } => {
                    loaded = true;
                }

                PlayerWorkerEvent::Mpv {
                    event: MpvEvent::PlaybackRestart,
                } => {
                    playing = true;
                }

                PlayerWorkerEvent::Mpv {
                    event:
                        MpvEvent::EndFile {
                            reason,
                            error_message,
                            ..
                        },
                } => match reason {
                    MpvEndReason::Eof => {
                        ended = true;
                        break;
                    }

                    MpvEndReason::Redirect => {
                        continue;
                    }

                    _ => {
                        panic!("Playback ended: {reason:?}, {error_message:?}");
                    }
                },

                PlayerWorkerEvent::FatalError { message }
                | PlayerWorkerEvent::CommandFailed { message, .. } => {
                    panic!("Playback failed: {message}");
                }

                PlayerWorkerEvent::Stopped => {
                    panic!("Worker stopped unexpectedly");
                }

                _ => {}
            }
        }

        assert!(loaded, "Video was not loaded");

        assert!(playing, "Playback did not start");

        assert!(ended, "Video did not finish");

        worker.shutdown().unwrap();

        println!("[Worker] Video playback completed successfully.");
    }

    #[test]
    #[ignore = "Requires native libmpv"]
    fn worker_observes_audio_properties() {
        let (mut worker, events) = start_worker();

        worker
            .send(PlayerCommand::SetVolume { volume: 65 })
            .unwrap();

        worker.send(PlayerCommand::SetMute { muted: true }).unwrap();

        let deadline = Instant::now() + Duration::from_secs(10);

        let mut volume_confirmed = false;
        let mut mute_confirmed = false;

        while Instant::now() < deadline {
            let event = match events.recv_timeout(Duration::from_millis(250)) {
                Ok(event) => event,

                Err(mpsc::RecvTimeoutError::Timeout) => {
                    continue;
                }

                Err(mpsc::RecvTimeoutError::Disconnected) => {
                    panic!("Worker disconnected");
                }
            };

            match event {
                PlayerWorkerEvent::Mpv {
                    event:
                        MpvEvent::PropertyChange {
                            property: MpvProperty::Volume,
                            value: MpvPropertyValue::Double(value),
                        },
                } => {
                    println!("[MPV] Volume: {value}");

                    if (value - 65.0).abs() < 0.01 {
                        volume_confirmed = true;
                    }
                }

                PlayerWorkerEvent::Mpv {
                    event:
                        MpvEvent::PropertyChange {
                            property: MpvProperty::Mute,
                            value: MpvPropertyValue::Flag(value),
                        },
                } => {
                    println!("[MPV] Muted: {value}");

                    if value {
                        mute_confirmed = true;
                    }
                }

                PlayerWorkerEvent::FatalError { message }
                | PlayerWorkerEvent::CommandFailed { message, .. } => {
                    panic!("Player failed: {message}");
                }

                PlayerWorkerEvent::Stopped => {
                    panic!("Worker stopped unexpectedly");
                }

                _ => {}
            }

            if volume_confirmed && mute_confirmed {
                break;
            }
        }

        assert!(volume_confirmed, "Volume change was not confirmed");

        assert!(mute_confirmed, "Mute change was not confirmed");

        worker.shutdown().unwrap();

        println!("[Worker] Audio properties confirmed.");
    }
}
