use serde::Serialize;
use serde_json::Value;

use super::movies::mapper::{first_image, first_string, normalize_image_url};

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CastMember {
    pub name: String,
    pub image: Option<String>,
}

fn profile_image(source: &Value) -> Option<String> {
    first_image(
        source,
        &[
            "profile_path",
            "profile_image",
            "image",
            "photo",
            "image_url",
        ],
    )
    .or_else(|| {
        // TMDB profile paths are filenames, not arbitrary relative URLs.
        let path = source.get("profile_path")?.as_str()?.strip_prefix('/')?;
        if path.is_empty()
            || !path
                .bytes()
                .all(|byte| byte.is_ascii_alphanumeric() || matches!(byte, b'.' | b'_' | b'-'))
        {
            return None;
        }
        if !(path.ends_with(".jpg") || path.ends_with(".png") || path.ends_with(".webp")) {
            return None;
        }
        normalize_image_url(&format!("https://image.tmdb.org/t/p/w185/{path}"))
    })
}

pub fn read_cast(source: &Value) -> Vec<CastMember> {
    let mut cast: Vec<CastMember> = Vec::new();
    for value in [
        source.pointer("/credits/cast"),
        source.get("cast"),
        source.get("actors"),
    ]
    .into_iter()
    .flatten()
    {
        let entries = match value {
            Value::Array(entries) => entries.clone(),
            Value::String(names) => names
                .split([',', '|'])
                .map(|name| Value::String(name.to_owned()))
                .collect(),
            _ => continue,
        };
        for entry in entries {
            let name = if let Some(name) = entry.as_str() {
                let name = name.trim();
                if name.is_empty()
                    || ["null", "none", "n/a"]
                        .iter()
                        .any(|empty| name.eq_ignore_ascii_case(empty))
                {
                    continue;
                }
                name.to_owned()
            } else if let Some(name) = first_string(&entry, &["name", "original_name"]) {
                name
            } else {
                continue;
            };
            let image = profile_image(&entry);
            if let Some(existing) = cast
                .iter_mut()
                .find(|actor| actor.name.eq_ignore_ascii_case(&name))
            {
                if existing.image.is_none() {
                    existing.image = image;
                }
            } else {
                cast.push(CastMember { name, image });
            }
        }
    }
    cast
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn retains_names_and_merges_portraits() {
        let cast = read_cast(
            &json!({"cast": "Actor One, Actor Two, actor one", "actors": [
                {"name": "Actor One", "profile_path": "/portrait.jpg"},
                {"name": "Actor Two", "image": "https://example.com/two.jpg"}
            ]}),
        );
        assert_eq!(cast.len(), 2);
        assert_eq!(
            cast[0].image.as_deref(),
            Some("https://image.tmdb.org/t/p/w185/portrait.jpg")
        );
        assert_eq!(
            cast[1].image.as_deref(),
            Some("https://example.com/two.jpg")
        );
    }

    #[test]
    fn accepts_credits_and_rejects_invalid_portraits() {
        let cast = read_cast(&json!({"credits": {"cast": [
            {"name": "One", "profile_path": "//evil.example/image.jpg"},
            {"name": "Two", "image": "javascript:alert(1)"},
            {"name": "Three", "image": "https://user:password@example.com/a.jpg"},
            {"name": "Four", "profile_path": null}
        ]}}));
        assert_eq!(cast.len(), 4);
        assert!(cast.iter().all(|actor| actor.image.is_none()));
        assert!(read_cast(&json!({"cast": "null"})).is_empty());
    }
}
