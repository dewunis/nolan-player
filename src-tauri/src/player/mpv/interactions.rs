use serde::Serialize;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum PlayerInteraction {
    ToggleFullscreen,
    ExitFullscreen,
    TogglePip,
}

impl PlayerInteraction {
    pub fn from_args(args: &[String]) -> Option<Self> {
        match args {
            [namespace, action] if namespace == "nolan-player" => match action.as_str() {
                "toggle-fullscreen" => Some(Self::ToggleFullscreen),

                "exit-fullscreen" => Some(Self::ExitFullscreen),

                "toggle-pip" => Some(Self::TogglePip),

                _ => None,
            },

            _ => None,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn args(values: &[&str]) -> Vec<String> {
        values.iter().map(|value| value.to_string()).collect()
    }

    #[test]
    fn parse_toggle_fullscreen() {
        assert_eq!(
            PlayerInteraction::from_args(&args(&["nolan-player", "toggle-fullscreen",])),
            Some(PlayerInteraction::ToggleFullscreen)
        );
    }

    #[test]
    fn parse_exit_fullscreen() {
        assert_eq!(
            PlayerInteraction::from_args(&args(&["nolan-player", "exit-fullscreen",])),
            Some(PlayerInteraction::ExitFullscreen)
        );
    }

    #[test]
    fn parse_toggle_pip() {
        assert_eq!(
            PlayerInteraction::from_args(&args(&["nolan-player", "toggle-pip",])),
            Some(PlayerInteraction::TogglePip)
        );
    }

    #[test]
    fn reject_unknown_namespace() {
        assert_eq!(
            PlayerInteraction::from_args(&args(&["unknown", "toggle-fullscreen",])),
            None
        );
    }

    #[test]
    fn reject_unknown_action() {
        assert_eq!(
            PlayerInteraction::from_args(&args(&["nolan-player", "unknown",])),
            None
        );
    }

    #[test]
    fn reject_invalid_arguments() {
        assert_eq!(PlayerInteraction::from_args(&[]), None);

        assert_eq!(
            PlayerInteraction::from_args(&args(&["nolan-player",])),
            None
        );
    }
}
