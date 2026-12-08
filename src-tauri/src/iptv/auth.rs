use serde_json::Value;

use super::{
    client::XtreamClient,
    models::IptvAccount,
};

fn parse_expiration(
    value: Option<&Value>,
) -> Result<Option<i64>, String> {
    match value {
        None | Some(Value::Null) => Ok(None),

        Some(Value::Number(number)) => number
            .as_i64()
            .map(Some)
            .ok_or_else(|| "Date d'expiration invalide.".into()),

        Some(Value::String(value)) if value.trim().is_empty() => {
            Ok(None)
        }

        Some(Value::String(value)) => value
            .trim()
            .parse::<i64>()
            .map(Some)
            .map_err(|_| "Date d'expiration invalide.".into()),

        _ => Err("Date d'expiration invalide.".into()),
    }
}

fn is_authenticated(value: Option<&Value>) -> bool {
    match value {
        Some(Value::Number(number)) => {
            number.as_i64() == Some(1)
        }

        Some(Value::String(value)) => value == "1",

        Some(Value::Bool(value)) => *value,

        _ => false,
    }
}

pub async fn authenticate(
    client: &XtreamClient,
) -> Result<IptvAccount, String> {
    let response = client.request(None).await?;

    let user_info = response
        .get("user_info")
        .ok_or("Informations du compte introuvables.")?;

    if !is_authenticated(user_info.get("auth")) {
        return Err(
            "Nom d'utilisateur ou mot de passe incorrect."
                .into()
        );
    }

    let status = user_info
        .get("status")
        .and_then(Value::as_str)
        .unwrap_or("Unknown")
        .trim()
        .to_string();

    let expires_at = parse_expiration(
        user_info.get("exp_date")
    )?;

    Ok(IptvAccount {
        status,
        expires_at,
    })
}

pub fn ensure_active(
    account: &IptvAccount,
) -> Result<(), String> {
    match account.status.to_lowercase().as_str() {
        "active" => Ok(()),

        "expired" => Err(
            "Votre abonnement IPTV a expiré.".into()
        ),

        "disabled" => Err(
            "Votre abonnement IPTV est désactivé.".into()
        ),

        "banned" => Err(
            "Votre compte IPTV est suspendu.".into()
        ),

        _ => Err(
            "Impossible de confirmer que l'abonnement est actif."
                .into()
        ),
    }
}