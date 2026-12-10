use reqwest::header::ACCEPT;
use reqwest::{Client, Url};
use serde::de::DeserializeOwned;
use serde_json::Value;
use std::time::Duration;

pub struct XtreamClient {
    client: Client,
    endpoint: Url,
    username: String,
    password: String,
}

impl XtreamClient {
    pub fn new(server_url: &str, username: String, password: String) -> Result<Self, String> {
        let base =
            Url::parse(server_url.trim()).map_err(|_| "URL du serveur invalide.".to_string())?;

        if !matches!(base.scheme(), "http" | "https")
            || base.host_str().is_none()
            || !base.username().is_empty()
            || base.password().is_some()
            || base.query().is_some()
            || base.fragment().is_some()
        {
            return Err("URL du serveur non autorisée.".into());
        }

        let endpoint = Url::parse(&format!(
            "{}/player_api.php",
            base.as_str().trim_end_matches('/')
        ))
        .map_err(|_| "Endpoint IPTV invalide.".to_string())?;

        let client = Client::builder()
            .user_agent("NolanPlayer/0.1.0")
            .timeout(Duration::from_secs(60))
            .connect_timeout(Duration::from_secs(15))
            .redirect(reqwest::redirect::Policy::none())
            .build()
            .map_err(|error| {
                eprintln!(
                    "[IPTV] Client initialization error: {:#?}",
                    error.without_url()
                );

                "Impossible d'initialiser le client HTTP.".to_string()
            })?;

        Ok(Self {
            client,
            endpoint,
            username,
            password,
        })
    }

    pub async fn request(&self, action: Option<&str>) -> Result<Value, String> {
        self.request_with_params(action, &[]).await
    }

    pub async fn request_with_params(
        &self,
        action: Option<&str>,
        extra_params: &[(&str, &str)],
    ) -> Result<Value, String> {
        let mut url = self.endpoint.clone();

        let action_name = action.unwrap_or("authentication");

        {
            let mut params = url.query_pairs_mut();

            params.append_pair("username", &self.username);
            params.append_pair("password", &self.password);

            if let Some(action) = action {
                params.append_pair("action", action);
            }

            for &(key, value) in extra_params {
                if matches!(key, "username" | "password" | "action") {
                    return Err("Paramètre IPTV réservé.".into());
                }

                params.append_pair(key, value);
            }
        }

        eprintln!("[IPTV] Request started");
        eprintln!("[IPTV] Endpoint: {}", self.endpoint);
        eprintln!("[IPTV] Action: {}", action_name);

        let response = self
            .client
            .get(url)
            // Programme information should never tie up a request for a full minute.
            .timeout(Duration::from_secs(if action == Some("get_short_epg") {
                12
            } else {
                60
            }))
            .header(ACCEPT, "application/json")
            .send()
            .await
            .map_err(|error| {
                let is_timeout = error.is_timeout();
                let is_connect = error.is_connect();

                eprintln!("[IPTV] Request failed: {}", action_name);
                eprintln!("[IPTV] Timeout: {}", is_timeout);
                eprintln!("[IPTV] Connection error: {}", is_connect);

                eprintln!("[IPTV] Error details: {:#?}", error.without_url());

                if is_timeout {
                    "Le serveur IPTV ne répond pas.".to_string()
                } else if is_connect {
                    "Impossible de joindre le serveur IPTV.".to_string()
                } else {
                    "Une erreur est survenue pendant la requête IPTV.".to_string()
                }
            })?;

        let status = response.status();

        eprintln!("[IPTV] HTTP status: {}", status);

        if status.is_redirection() {
            eprintln!("[IPTV] Server returned a redirect.");

            return Err("Le serveur IPTV demande une redirection HTTP.".to_string());
        }

        if !status.is_success() {
            return Err(format!(
                "Le serveur IPTV a retourné une erreur HTTP {}.",
                status
            ));
        }

        let data = response.json::<Value>().await.map_err(|error| {
            eprintln!("[IPTV] JSON decoding error: {:#?}", error.without_url());

            "Réponse IPTV invalide.".to_string()
        })?;

        eprintln!("[IPTV] Request successful: {}", action_name);

        Ok(data)
    }

    pub async fn request_as<T>(&self, action: Option<&str>) -> Result<T, String>
    where
        T: DeserializeOwned,
    {
        self.request_as_with_params(action, &[]).await
    }

    pub async fn request_as_with_params<T>(
        &self,
        action: Option<&str>,
        extra_params: &[(&str, &str)],
    ) -> Result<T, String>
    where
        T: DeserializeOwned,
    {
        let data = self.request_with_params(action, extra_params).await?;

        serde_json::from_value::<T>(data).map_err(|_| {
            eprintln!(
                "[IPTV] Deserialization failed for {}",
                action.unwrap_or("authentication")
            );

            format!(
                "Format de réponse invalide pour {}.",
                action.unwrap_or("authentication")
            )
        })
    }
}
