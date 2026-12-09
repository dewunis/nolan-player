use crate::player::{
    models::PlaybackMediaType,
    mpv::{MAX_PLAYBACK_SPEED, MIN_PLAYBACK_SPEED, is_valid_playback_speed},
    state::{PlaybackSnapshot, PlaybackStatus},
    worker::PlayerCommand,
};

pub(super) fn validate_playback_command(
    snapshot: &PlaybackSnapshot,
    command: PlayerCommand,
) -> Result<PlayerCommand, String> {
    if !snapshot.initialized {
        return Err("Le lecteur n'est pas initialisé.".into());
    }

    let media = snapshot
        .media
        .as_ref()
        .ok_or_else(|| "Aucun média n'est actuellement chargé.".to_string())?;

    if !matches!(
        snapshot.status,
        PlaybackStatus::Ready
            | PlaybackStatus::Playing
            | PlaybackStatus::Paused
            | PlaybackStatus::Buffering
    ) {
        return Err("Le média n'est pas prêt.".into());
    }

    match command {
        PlayerCommand::SeekAbsolute { position } => {
            validate_seek(snapshot)?;

            if !position.is_finite() || position < 0.0 {
                return Err("Position de lecture invalide.".into());
            }

            let position = normalize_position(position, snapshot.duration);

            Ok(PlayerCommand::SeekAbsolute { position })
        }

        PlayerCommand::SeekRelative { offset } => {
            validate_seek(snapshot)?;

            if !offset.is_finite() {
                return Err("Déplacement temporel invalide.".into());
            }

            Ok(PlayerCommand::SeekRelative { offset })
        }

        PlayerCommand::SetSpeed { speed } => {
            if matches!(media.media_type, PlaybackMediaType::Live) {
                return Err(
                    "La vitesse de lecture ne peut pas être modifiée sur le Live TV.".into(),
                );
            }

            if !is_valid_playback_speed(speed) {
                return Err(format!(
                    "La vitesse doit être comprise entre {} et {}.",
                    MIN_PLAYBACK_SPEED, MAX_PLAYBACK_SPEED,
                ));
            }

            Ok(PlayerCommand::SetSpeed { speed })
        }

        _ => Err("Commande de lecture avancée invalide.".into()),
    }
}

fn validate_seek(snapshot: &PlaybackSnapshot) -> Result<(), String> {
    let media = snapshot
        .media
        .as_ref()
        .ok_or_else(|| "Aucun média n'est actuellement chargé.".to_string())?;

    if matches!(media.media_type, PlaybackMediaType::Live) {
        return Err("La navigation temporelle n'est pas disponible sur le Live TV.".into());
    }

    if snapshot.seekable != Some(true) {
        return Err("Ce média ne permet pas la navigation temporelle.".into());
    }

    Ok(())
}

fn normalize_position(position: f64, duration: Option<f64>) -> f64 {
    let position = position.max(0.0);

    match duration {
        Some(duration) if duration.is_finite() && duration >= 0.0 => position.min(duration),

        _ => position,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    use crate::player::state::PlaybackMedia;

    fn movie_snapshot() -> PlaybackSnapshot {
        PlaybackSnapshot {
            initialized: true,

            status: PlaybackStatus::Playing,

            media: Some(PlaybackMedia {
                playlist_id: "playlist-1".into(),
                media_id: 100,
                media_type: PlaybackMediaType::Movie,
                title: "Example Movie".into(),
            }),

            position: Some(120.0),

            duration: Some(7200.0),

            seekable: Some(true),

            speed: Some(1.0),

            ..PlaybackSnapshot::default()
        }
    }

    fn live_snapshot() -> PlaybackSnapshot {
        let mut snapshot = movie_snapshot();

        snapshot.media.as_mut().unwrap().media_type = PlaybackMediaType::Live;

        snapshot
    }

    #[test]
    fn accept_absolute_seek() {
        let snapshot = movie_snapshot();

        let result =
            validate_playback_command(&snapshot, PlayerCommand::SeekAbsolute { position: 600.0 })
                .unwrap();

        assert!(matches!(
            result,
            PlayerCommand::SeekAbsolute {
                position,
            } if position == 600.0
        ));
    }

    #[test]
    fn clamp_position_to_duration() {
        let snapshot = movie_snapshot();

        let result =
            validate_playback_command(&snapshot, PlayerCommand::SeekAbsolute { position: 9000.0 })
                .unwrap();

        assert!(matches!(
            result,
            PlayerCommand::SeekAbsolute {
                position,
            } if position == 7200.0
        ));
    }

    #[test]
    fn accept_absolute_seek_without_duration() {
        let mut snapshot = movie_snapshot();

        snapshot.duration = None;

        let result =
            validate_playback_command(&snapshot, PlayerCommand::SeekAbsolute { position: 600.0 })
                .unwrap();

        assert!(matches!(
            result,
            PlayerCommand::SeekAbsolute {
                position,
            } if position == 600.0
        ));
    }

    #[test]
    fn reject_negative_position() {
        let snapshot = movie_snapshot();

        assert!(
            validate_playback_command(&snapshot, PlayerCommand::SeekAbsolute { position: -10.0 },)
                .is_err()
        );
    }

    #[test]
    fn accept_forward_seek() {
        let snapshot = movie_snapshot();

        assert!(
            validate_playback_command(&snapshot, PlayerCommand::SeekRelative { offset: 10.0 },)
                .is_ok()
        );
    }

    #[test]
    fn accept_backward_seek() {
        let snapshot = movie_snapshot();

        assert!(
            validate_playback_command(&snapshot, PlayerCommand::SeekRelative { offset: -10.0 },)
                .is_ok()
        );
    }

    #[test]
    fn reject_non_finite_seek_values() {
        let snapshot = movie_snapshot();

        for value in [f64::NAN, f64::INFINITY, f64::NEG_INFINITY] {
            assert!(
                validate_playback_command(
                    &snapshot,
                    PlayerCommand::SeekAbsolute { position: value },
                )
                .is_err()
            );

            assert!(
                validate_playback_command(
                    &snapshot,
                    PlayerCommand::SeekRelative {
                        offset: value,
                    },
                )
                .is_err()
            );
        }
    }

    #[test]
    fn reject_seek_on_non_seekable_media() {
        let mut snapshot = movie_snapshot();

        snapshot.seekable = Some(false);

        assert!(
            validate_playback_command(&snapshot, PlayerCommand::SeekAbsolute { position: 60.0 },)
                .is_err()
        );
    }

    #[test]
    fn reject_seek_when_seekability_is_unknown() {
        let mut snapshot = movie_snapshot();

        snapshot.seekable = None;

        assert!(
            validate_playback_command(&snapshot, PlayerCommand::SeekRelative { offset: 10.0 },)
                .is_err()
        );
    }

    #[test]
    fn reject_live_tv_seek() {
        let snapshot = live_snapshot();

        assert!(
            validate_playback_command(&snapshot, PlayerCommand::SeekAbsolute { position: 60.0 },)
                .is_err()
        );

        assert!(
            validate_playback_command(&snapshot, PlayerCommand::SeekRelative { offset: 10.0 },)
                .is_err()
        );
    }

    #[test]
    fn accept_valid_speed() {
        let snapshot = movie_snapshot();

        for speed in [0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0] {
            assert!(
                validate_playback_command(&snapshot, PlayerCommand::SetSpeed { speed },).is_ok()
            );
        }
    }

    #[test]
    fn reject_invalid_speed() {
        let snapshot = movie_snapshot();

        for speed in [-1.0, 0.0, 0.25, 2.5, f64::NAN, f64::INFINITY] {
            assert!(
                validate_playback_command(&snapshot, PlayerCommand::SetSpeed { speed },).is_err()
            );
        }
    }

    #[test]
    fn reject_speed_on_live_tv() {
        let snapshot = live_snapshot();

        assert!(
            validate_playback_command(&snapshot, PlayerCommand::SetSpeed { speed: 1.5 },).is_err()
        );
    }

    #[test]
    fn accept_speed_on_non_seekable_movie() {
        let mut snapshot = movie_snapshot();

        snapshot.seekable = Some(false);

        assert!(
            validate_playback_command(&snapshot, PlayerCommand::SetSpeed { speed: 1.5 },).is_ok()
        );
    }

    #[test]
    fn reject_command_during_loading() {
        let mut snapshot = movie_snapshot();

        snapshot.status = PlaybackStatus::Loading;

        assert!(
            validate_playback_command(&snapshot, PlayerCommand::SeekAbsolute { position: 60.0 },)
                .is_err()
        );
    }

    #[test]
    fn accept_command_during_pause() {
        let mut snapshot = movie_snapshot();

        snapshot.status = PlaybackStatus::Paused;

        snapshot.paused = true;

        assert!(
            validate_playback_command(&snapshot, PlayerCommand::SeekRelative { offset: -10.0 },)
                .is_ok()
        );
    }

    #[test]
    fn reject_command_without_media() {
        let mut snapshot = movie_snapshot();

        snapshot.media = None;

        assert!(
            validate_playback_command(&snapshot, PlayerCommand::SetSpeed { speed: 1.5 },).is_err()
        );
    }

    #[test]
    fn reject_command_without_initialization() {
        let mut snapshot = movie_snapshot();

        snapshot.initialized = false;

        assert!(
            validate_playback_command(&snapshot, PlayerCommand::SeekAbsolute { position: 60.0 },)
                .is_err()
        );
    }

    #[test]
    fn reject_unrelated_command() {
        let snapshot = movie_snapshot();

        assert!(validate_playback_command(&snapshot, PlayerCommand::Play,).is_err());
    }

    #[test]
    fn reject_command_when_stopped() {
        let mut snapshot = movie_snapshot();

        snapshot.status = PlaybackStatus::Stopped;

        assert!(
            validate_playback_command(&snapshot, PlayerCommand::SetSpeed { speed: 1.5 },).is_err()
        );
    }
}
