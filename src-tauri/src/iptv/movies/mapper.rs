use reqwest::Url;
use serde_json::Value;

use super::models::{LocalMovie, MovieDetails};

fn clean_string(value: &str) -> Option<String> {
    let value = value.trim();

    if value.is_empty()
        || value.eq_ignore_ascii_case("null")
        || value.eq_ignore_ascii_case("n/a")
        || value.eq_ignore_ascii_case("none")
    {
        return None;
    }

    Some(value.to_string())
}

fn read_string(value: &Value) -> Option<String> {
    match value {
        Value::String(value) => clean_string(value),
        Value::Number(value) => Some(value.to_string()),
        _ => None,
    }
}

pub(in crate::iptv) fn first_string(source: &Value, keys: &[&str]) -> Option<String> {
    keys.iter()
        .find_map(|key| source.get(*key).and_then(read_string))
}

fn read_number(value: &Value) -> Option<f64> {
    let number = match value {
        Value::Number(value) => value.as_f64(),

        Value::String(value) => value.trim().parse::<f64>().ok(),

        _ => None,
    }?;

    number.is_finite().then_some(number)
}

pub(in crate::iptv) fn normalize_rating(value: f64) -> Option<f64> {
    if value.is_finite() && value > 0.0 && value <= 10.0 {
        Some(value)
    } else {
        None
    }
}

pub(in crate::iptv) fn read_rating(value: &Value) -> Option<f64> {
    read_number(value).and_then(normalize_rating)
}

fn read_list(value: &Value, separators: &[char]) -> Vec<String> {
    let values: Vec<String> = match value {
        Value::Array(items) => items.iter().filter_map(read_string).collect(),

        Value::String(value) => value.split(separators).filter_map(clean_string).collect(),

        _ => Vec::new(),
    };

    let mut result = Vec::new();

    for value in values {
        if !result
            .iter()
            .any(|existing: &String| existing.eq_ignore_ascii_case(&value))
        {
            result.push(value);
        }
    }

    result
}

pub(in crate::iptv) fn first_list(
    source: &Value,
    keys: &[&str],
    separators: &[char],
) -> Vec<String> {
    keys.iter()
        .filter_map(|key| source.get(*key))
        .map(|value| read_list(value, separators))
        .find(|values| !values.is_empty())
        .unwrap_or_default()
}

pub(in crate::iptv) fn normalize_image_url(value: &str) -> Option<String> {
    let value = value.trim();

    let url = Url::parse(value).ok()?;

    if !matches!(url.scheme(), "http" | "https")
        || url.host_str().is_none()
        || !url.username().is_empty()
        || url.password().is_some()
    {
        return None;
    }

    Some(url.to_string())
}

pub(in crate::iptv) fn first_image(source: &Value, keys: &[&str]) -> Option<String> {
    keys.iter().find_map(|key| {
        source
            .get(*key)
            .and_then(read_string)
            .and_then(|value| normalize_image_url(&value))
    })
}

pub(in crate::iptv) fn read_backdrops(source: &Value) -> Vec<String> {
    let Some(value) = source.get("backdrop_path") else {
        return Vec::new();
    };

    let values: Vec<String> = match value {
        Value::Array(items) => items.iter().filter_map(read_string).collect(),

        Value::String(value) => {
            vec![value.to_string()]
        }

        _ => Vec::new(),
    };

    let mut result = Vec::new();

    for value in values {
        if let Some(url) = normalize_image_url(&value) {
            if !result.contains(&url) {
                result.push(url);
            }
        }
    }

    result
}

fn parse_year(value: &str) -> Option<u32> {
    let year = value.get(..4)?.parse::<u32>().ok()?;

    (1800..=2200).contains(&year).then_some(year)
}

pub(in crate::iptv) fn read_year(source: &Value, release_date: Option<&str>) -> Option<u32> {
    first_string(source, &["year"])
        .as_deref()
        .and_then(parse_year)
        .or_else(|| release_date.and_then(parse_year))
}

fn parse_duration(value: &str) -> Option<u64> {
    let parts: Vec<&str> = value.trim().split(':').collect();

    match parts.as_slice() {
        [hours, minutes, seconds] => {
            let hours = hours.parse::<u64>().ok()?;
            let minutes = minutes.parse::<u64>().ok()?;
            let seconds = seconds.parse::<u64>().ok()?;

            if minutes >= 60 || seconds >= 60 {
                return None;
            }

            hours
                .checked_mul(3600)?
                .checked_add(minutes * 60)?
                .checked_add(seconds)
        }

        [minutes, seconds] => {
            let minutes = minutes.parse::<u64>().ok()?;
            let seconds = seconds.parse::<u64>().ok()?;

            if seconds >= 60 {
                return None;
            }

            minutes.checked_mul(60)?.checked_add(seconds)
        }

        _ => None,
    }
}

pub(in crate::iptv) fn read_duration(source: &Value) -> Option<u64> {
    const MAX_DURATION: u64 = 7 * 24 * 3600;

    let duration = source
        .get("duration_secs")
        .and_then(read_number)
        .filter(|value| *value >= 1.0 && *value <= MAX_DURATION as f64)
        .map(|value| value.round() as u64)
        .or_else(|| {
            first_string(source, &["duration"])
                .as_deref()
                .and_then(parse_duration)
        })?;

    if duration == 0 || duration > MAX_DURATION {
        return None;
    }

    Some(duration)
}

fn is_youtube_id(value: &str) -> bool {
    value.len() == 11
        && value
            .bytes()
            .all(|byte| byte.is_ascii_alphanumeric() || byte == b'-' || byte == b'_')
}

pub(in crate::iptv) fn normalize_youtube_id(value: &str) -> Option<String> {
    let value = value.trim();

    if is_youtube_id(value) {
        return Some(value.to_string());
    }

    let url = Url::parse(value).ok()?;

    if !matches!(url.scheme(), "http" | "https")
        || !url.username().is_empty()
        || url.password().is_some()
    {
        return None;
    }

    let host = url.host_str()?;

    let candidate = match host {
        "youtu.be" => url.path_segments()?.next()?.to_string(),

        "youtube.com" | "www.youtube.com" | "m.youtube.com" => {
            if url.path() == "/watch" {
                url.query_pairs()
                    .find(|(key, _)| key == "v")?
                    .1
                    .into_owned()
            } else {
                let mut segments = url.path_segments()?;

                match segments.next()? {
                    "embed" | "shorts" => segments.next()?.to_string(),

                    _ => return None,
                }
            }
        }

        _ => return None,
    };

    is_youtube_id(&candidate).then_some(candidate)
}

pub(super) fn map_movie_details(local: LocalMovie, response: &Value) -> MovieDetails {
    let info = &response["info"];

    let movie_data = &response["movie_data"];

    let title = first_string(info, &["name", "title"])
        .or_else(|| first_string(movie_data, &["name"]))
        .unwrap_or_else(|| local.name.clone());

    let original_title = first_string(info, &["original_name", "o_name", "original_title"]);

    let poster = first_image(info, &["movie_image", "cover_big", "cover"])
        .or_else(|| local.image.as_deref().and_then(normalize_image_url));

    let backdrops = read_backdrops(info);

    let synopsis = first_string(info, &["plot", "description", "overview"]);

    let genres = first_list(info, &["genre", "genres"], &[',', '/', '|']);

    let cast = first_list(info, &["cast", "actors"], &[',', '|']);

    let director = first_string(info, &["director"]);

    let country = first_string(info, &["country"]);

    let release_date = first_string(info, &["releasedate", "release_date", "releaseDate"]);

    let year = read_year(info, release_date.as_deref());

    let rating = info
        .get("rating")
        .and_then(read_rating)
        .or_else(|| local.rating.and_then(normalize_rating));

    let duration_seconds = read_duration(info);

    let trailer_youtube_id = first_string(info, &["youtube_trailer", "trailer"])
        .as_deref()
        .and_then(normalize_youtube_id);

    MovieDetails {
        id: local.id,
        title,
        original_title,
        poster,
        backdrops,
        synopsis,
        genres,
        cast,
        director,
        country,
        release_date,
        year,
        rating,
        duration_seconds,
        trailer_youtube_id,
        container_extension: local.container_extension,
        category_id: local.category_id,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    use serde_json::json;

    fn local_movie() -> LocalMovie {
        LocalMovie {
            id: 125,

            name: "Example Movie".into(),

            image: Some("https://example.com/poster.jpg".into()),

            rating: Some(7.5),

            container_extension: Some("mp4".into()),

            category_id: Some("action".into()),
        }
    }

    #[test]
    fn map_complete_movie_details() {
        let response = json!({
            "info": {
                "name": "Example Movie",
                "original_name": "Original Movie",
                "movie_image": "https://example.com/movie.jpg",
                "backdrop_path": [
                    "https://example.com/backdrop.jpg"
                ],
                "plot": "Example synopsis",
                "genre": "Action, Thriller",
                "cast": "Actor One, Actor Two",
                "director": "Example Director",
                "country": "France",
                "releasedate": "2026-01-15",
                "rating": "8.5",
                "duration_secs": "7200",
                "youtube_trailer": "abcdefghijk"
            }
        });

        let movie = map_movie_details(local_movie(), &response);

        assert_eq!(movie.id, 125);

        assert_eq!(movie.title, "Example Movie");

        assert_eq!(movie.original_title.as_deref(), Some("Original Movie"));

        assert_eq!(movie.rating, Some(8.5));

        assert_eq!(movie.year, Some(2026));

        assert_eq!(movie.duration_seconds, Some(7200));

        assert_eq!(movie.cast.len(), 2);

        assert_eq!(movie.genres.len(), 2);

        assert_eq!(movie.backdrops.len(), 1);

        assert_eq!(movie.trailer_youtube_id.as_deref(), Some("abcdefghijk"));
    }

    #[test]
    fn fallback_to_local_catalog() {
        let movie = map_movie_details(local_movie(), &json!({}));

        assert_eq!(movie.title, "Example Movie");

        assert_eq!(movie.rating, Some(7.5));

        assert!(movie.poster.is_some());

        assert!(movie.synopsis.is_none());

        assert!(movie.cast.is_empty());
    }

    #[test]
    fn accept_numeric_rating() {
        assert_eq!(read_rating(&json!(8.5)), Some(8.5));
    }

    #[test]
    fn accept_string_rating() {
        assert_eq!(read_rating(&json!("8.5")), Some(8.5));
    }

    #[test]
    fn reject_invalid_ratings() {
        for rating in [
            json!(0),
            json!(-1),
            json!(11),
            json!("invalid"),
            json!(null),
        ] {
            assert_eq!(read_rating(&rating), None);
        }
    }

    #[test]
    fn parse_hour_duration() {
        assert_eq!(parse_duration("02:15:30"), Some(8130));
    }

    #[test]
    fn parse_minute_duration() {
        assert_eq!(parse_duration("15:30"), Some(930));
    }

    #[test]
    fn reject_invalid_duration() {
        assert_eq!(parse_duration("01:75:00"), None);

        assert_eq!(parse_duration("invalid"), None);
    }

    #[test]
    fn remove_duplicate_cast_members() {
        let cast = read_list(&json!("Actor One, Actor Two, Actor One"), &[',']);

        assert_eq!(cast.len(), 2);
    }

    #[test]
    fn accept_youtube_video_id() {
        assert_eq!(
            normalize_youtube_id("abcdefghijk"),
            Some("abcdefghijk".into())
        );
    }

    #[test]
    fn extract_youtube_video_id_from_url() {
        assert_eq!(
            normalize_youtube_id("https://www.youtube.com/watch?v=abcdefghijk"),
            Some("abcdefghijk".into())
        );
    }

    #[test]
    fn extract_short_youtube_url() {
        assert_eq!(
            normalize_youtube_id("https://youtu.be/abcdefghijk"),
            Some("abcdefghijk".into())
        );
    }

    #[test]
    fn reject_untrusted_trailer_url() {
        assert_eq!(
            normalize_youtube_id("https://example.com/watch?v=abcdefghijk"),
            None
        );
    }

    #[test]
    fn reject_unsupported_image_urls() {
        assert_eq!(normalize_image_url("javascript:alert(1)"), None);

        assert_eq!(normalize_image_url("file:///test.jpg"), None);
    }
}
