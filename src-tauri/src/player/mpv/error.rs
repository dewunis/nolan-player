use std::fmt;

#[derive(Debug)]
pub enum MpvError {
    LibraryNotFound,
    LibraryLoad(String),
    SymbolLoad(String),
    ContextCreation,
    InvalidString,
    IncompatibleApi(u32),
    Api { code: i32, message: String },
}

impl fmt::Display for MpvError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::LibraryNotFound => {
                write!(f, "Bibliothèque libmpv introuvable.")
            }

            Self::LibraryLoad(message) => {
                write!(f, "Impossible de charger libmpv : {message}")
            }

            Self::SymbolLoad(message) => {
                write!(f, "Fonction MPV introuvable : {message}")
            }

            Self::ContextCreation => {
                write!(f, "Impossible de créer une instance MPV.")
            }

            Self::InvalidString => {
                write!(f, "Chaîne de caractères invalide.")
            }

            Self::IncompatibleApi(version) => {
                write!(f, "Version majeure de l'API MPV incompatible : {version}")
            }

            Self::Api { code, message } => {
                write!(f, "Erreur MPV ({code}) : {message}")
            }
        }
    }
}

impl std::error::Error for MpvError {}
