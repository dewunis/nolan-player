use std::collections::{BTreeMap, HashSet};

use serde_json::Value;

use crate::iptv::movies::mapper::{
    first_image, first_list, first_string, normalize_image_url, normalize_rating,
    normalize_youtube_id, read_backdrops, read_duration, read_rating, read_year,
};

use super::models::{LocalSeries, SeriesDetails, SeriesEpisode, SeriesSeason};

fn read_id(value: &Value) -> Option<i64> {
    let id = match value {
        Value::Number(number) => number.as_i64(),

        Value::String(value) => value.trim().parse::<i64>().ok(),

        _ => None,
    }?;

    (id > 0).then_some(id)
}

fn read_u32(value: &Value) -> Option<u32> {
    match value {
        Value::Number(number) => number.as_u64().and_then(|value| u32::try_from(value).ok()),

        Value::String(value) => value.trim().parse::<u32>().ok(),

        _ => None,
    }
}

fn first_u32(source: &Value, keys: &[&str]) -> Option<u32> {
    keys.iter()
        .find_map(|key| source.get(*key).and_then(read_u32))
}

fn normalize_extension(value: &str) -> Option<String> {
    let extension = value.trim().trim_start_matches('.').to_ascii_lowercase();

    if extension.is_empty()
        || extension.len() > 10
        || !extension.bytes().all(|byte| byte.is_ascii_alphanumeric())
    {
        return None;
    }

    Some(extension)
}

fn empty_season(number: u32) -> SeriesSeason {
    let title = if number == 0 {
        "Épisodes spéciaux".to_string()
    } else {
        format!("Saison {number}")
    };

    SeriesSeason {
        number,
        title,
        poster: None,
        synopsis: None,
        release_date: None,
        episodes: Vec::new(),
    }
}

fn map_season(source: &Value) -> Option<SeriesSeason> {
    let number = first_u32(source, &["season_number", "season"])?;

    let mut season = empty_season(number);

    if let Some(title) = first_string(source, &["name", "title"]) {
        season.title = title;
    }

    season.poster = first_image(source, &["cover_big", "cover", "poster_path"]);

    season.synopsis = first_string(source, &["overview", "plot", "description"]);

    season.release_date = first_string(source, &["air_date", "release_date", "releasedate"]);

    Some(season)
}

fn map_episode(
    source: &Value,
    series_id: i64,
    fallback_season: Option<u32>,
) -> Option<SeriesEpisode> {
    let id = source.get("id").and_then(read_id)?;

    let season_number = first_u32(source, &["season", "season_number"]).or(fallback_season)?;

    let episode_number = first_u32(source, &["episode_num", "episode_number"]);

    let info = &source["info"];

    let title = first_string(source, &["title", "name"])
        .or_else(|| first_string(info, &["name", "title"]))
        .unwrap_or_else(|| match episode_number {
            Some(number) => {
                format!("Épisode {number}")
            }

            None => {
                format!("Épisode #{id}")
            }
        });

    let image = first_image(info, &["movie_image", "cover_big", "cover", "image"])
        .or_else(|| first_image(source, &["image", "movie_image"]));

    let synopsis = first_string(info, &["plot", "description", "overview"])
        .or_else(|| first_string(source, &["plot", "description"]));

    let duration_seconds = read_duration(info).or_else(|| read_duration(source));

    let release_date = first_string(info, &["releasedate", "release_date", "air_date"])
        .or_else(|| first_string(source, &["release_date", "air_date"]));

    let rating = info
        .get("rating")
        .and_then(read_rating)
        .or_else(|| source.get("rating").and_then(read_rating));

    let container_extension = first_string(source, &["container_extension"])
        .as_deref()
        .and_then(normalize_extension);

    Some(SeriesEpisode {
        id,
        series_id,
        season_number,
        episode_number,
        title,
        image,
        synopsis,
        duration_seconds,
        release_date,
        rating,
        container_extension,
    })
}

fn insert_episode(
    seasons: &mut BTreeMap<u32, SeriesSeason>,
    seen_ids: &mut HashSet<i64>,
    episode: SeriesEpisode,
) {
    if !seen_ids.insert(episode.id) {
        return;
    }

    seasons
        .entry(episode.season_number)
        .or_insert_with(|| empty_season(episode.season_number))
        .episodes
        .push(episode);
}

fn read_seasons(response: &Value, series_id: i64) -> Vec<SeriesSeason> {
    let mut seasons = BTreeMap::<u32, SeriesSeason>::new();

    let mut seen_ids = HashSet::<i64>::new();

    // Read season metadata.
    if let Some(items) = response["seasons"].as_array() {
        for item in items {
            if let Some(season) = map_season(item) {
                seasons.insert(season.number, season);
            }
        }
    }

    // Read episodes.
    match &response["episodes"] {
        // Episodes grouped by season number.
        Value::Object(groups) => {
            for (season_key, items) in groups {
                let fallback_season = season_key.parse::<u32>().ok();

                let Some(items) = items.as_array() else {
                    continue;
                };

                for item in items {
                    if let Some(episode) = map_episode(item, series_id, fallback_season) {
                        insert_episode(&mut seasons, &mut seen_ids, episode);
                    }
                }
            }
        }

        // Flat or nested arrays of episodes.
        Value::Array(items) => {
            for item in items {
                if let Some(group) = item.as_array() {
                    for entry in group {
                        if let Some(episode) = map_episode(entry, series_id, None) {
                            insert_episode(&mut seasons, &mut seen_ids, episode);
                        }
                    }
                } else if let Some(episode) = map_episode(item, series_id, None) {
                    insert_episode(&mut seasons, &mut seen_ids, episode);
                }
            }
        }

        _ => {}
    }

    let mut result: Vec<SeriesSeason> = seasons.into_values().collect();

    // Sort episodes numerically.
    for season in &mut result {
        season.episodes.sort_by_key(|episode| {
            (
                episode.episode_number.is_none(),
                episode.episode_number.unwrap_or(u32::MAX),
                episode.id,
            )
        });
    }

    result
}

pub(super) fn map_series_details(local: LocalSeries, response: &Value) -> SeriesDetails {
    let info = &response["info"];

    let title = first_string(info, &["name", "title"]).unwrap_or_else(|| local.name.clone());

    let original_title = first_string(info, &["original_name", "original_title", "o_name"]);

    let poster = first_image(info, &["cover", "cover_big", "movie_image"])
        .or_else(|| local.image.as_deref().and_then(normalize_image_url));

    let backdrops = read_backdrops(info);

    let synopsis = first_string(info, &["plot", "description", "overview"]);

    let genres = first_list(info, &["genre", "genres"], &[',', '/', '|']);

    let cast = first_list(info, &["cast", "actors"], &[',', '|']);

    let director = first_string(info, &["director"]);

    let country = first_string(info, &["country"]);

    let release_date = first_string(
        info,
        &[
            "releaseDate",
            "release_date",
            "releasedate",
            "first_air_date",
        ],
    );

    let year = read_year(info, release_date.as_deref());

    let rating = info
        .get("rating")
        .and_then(read_rating)
        .or_else(|| local.rating.and_then(normalize_rating));

    let trailer_youtube_id = first_string(info, &["youtube_trailer", "trailer"])
        .as_deref()
        .and_then(normalize_youtube_id);

    let seasons = read_seasons(response, local.id);

    let total_episodes = seasons.iter().map(|season| season.episodes.len()).sum();

    SeriesDetails {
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
        trailer_youtube_id,
        category_id: local.category_id,
        seasons,
        total_episodes,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    use serde_json::json;

    fn local_series() -> LocalSeries {
        LocalSeries {
            id: 100,

            name: "Example Series".into(),

            image: Some("https://example.com/cover.jpg".into()),

            rating: Some(8.0),

            category_id: Some("drama".into()),
        }
    }

    #[test]
    fn map_series_metadata() {
        let response = json!({
            "info": {
                "name": "Test Series",
                "rating": "9.2",
                "plot": "Description",
                "genre": "Action, Drama",
                "releaseDate": "2023-01-01"
            }
        });

        let series = map_series_details(local_series(), &response);

        assert_eq!(series.id, 100);

        assert_eq!(series.title, "Test Series");

        assert_eq!(series.rating, Some(9.2));

        assert_eq!(series.year, Some(2023));

        assert_eq!(series.genres.len(), 2);
    }

    #[test]
    fn sort_seasons_numerically() {
        let response = json!({
            "episodes": {
                "10": [{
                    "id": "1001",
                    "episode_num": 1
                }],
                "2": [{
                    "id": "201",
                    "episode_num": 1
                }],
                "1": [{
                    "id": "101",
                    "episode_num": 1
                }]
            }
        });

        let series = map_series_details(local_series(), &response);

        let numbers: Vec<u32> = series.seasons.iter().map(|season| season.number).collect();

        assert_eq!(numbers, vec![1, 2, 10]);

        assert_eq!(series.total_episodes, 3);
    }

    #[test]
    fn sort_episodes_numerically() {
        let response = json!({
            "episodes": {
                "1": [
                    {
                        "id": 103,
                        "episode_num": 3
                    },
                    {
                        "id": 101,
                        "episode_num": 1
                    },
                    {
                        "id": 102,
                        "episode_num": 2
                    }
                ]
            }
        });

        let series = map_series_details(local_series(), &response);

        let ids: Vec<i64> = series.seasons[0]
            .episodes
            .iter()
            .map(|episode| episode.id)
            .collect();

        assert_eq!(ids, vec![101, 102, 103]);
    }

    #[test]
    fn accept_flat_episode_array() {
        let response = json!({
            "episodes": [
                {
                    "id": "101",
                    "season": "1",
                    "episode_num": "1",
                    "container_extension": "mkv"
                }
            ]
        });

        let series = map_series_details(local_series(), &response);

        assert_eq!(series.total_episodes, 1);

        let episode = &series.seasons[0].episodes[0];

        assert_eq!(episode.id, 101);

        assert_eq!(episode.series_id, 100);

        assert_eq!(episode.season_number, 1);

        assert_eq!(episode.container_extension.as_deref(), Some("mkv"),);
    }

    #[test]
    fn remove_duplicate_episodes() {
        let response = json!({
            "episodes": {
                "1": [
                    {
                        "id": 101,
                        "episode_num": 1
                    },
                    {
                        "id": 101,
                        "episode_num": 1
                    }
                ]
            }
        });

        let series = map_series_details(local_series(), &response);

        assert_eq!(series.total_episodes, 1);
    }

    #[test]
    fn reject_invalid_episode_ids() {
        let response = json!({
            "episodes": {
                "1": [
                    { "id": -1 },
                    { "id": 0 },
                    { "id": "invalid" },
                    { "id": 101 }
                ]
            }
        });

        let series = map_series_details(local_series(), &response);

        assert_eq!(series.total_episodes, 1);
    }

    #[test]
    fn preserve_special_season() {
        let response = json!({
            "episodes": {
                "0": [{
                    "id": 50,
                    "episode_num": 1
                }]
            }
        });

        let series = map_series_details(local_series(), &response);

        assert_eq!(series.seasons[0].number, 0);

        assert_eq!(series.total_episodes, 1);
    }

    #[test]
    fn fallback_to_local_metadata() {
        let series = map_series_details(local_series(), &json!({}));

        assert_eq!(series.title, "Example Series");

        assert_eq!(series.rating, Some(8.0));

        assert!(series.poster.is_some());

        assert!(series.seasons.is_empty());
    }

    #[test]
    fn preserve_empty_season_metadata() {
        let response = json!({
            "seasons": [
                {
                    "season_number": 2,
                    "name": "Season Two"
                }
            ],
            "episodes": {}
        });

        let series = map_series_details(local_series(), &response);

        assert_eq!(series.seasons.len(), 1);

        assert_eq!(series.seasons[0].number, 2);

        assert!(series.seasons[0].episodes.is_empty());
    }

    #[test]
    fn reject_invalid_container_extensions() {
        assert_eq!(normalize_extension("MKV"), Some("mkv".into()));

        assert_eq!(normalize_extension("../mp4"), None);

        assert_eq!(normalize_extension(""), None);
    }
}
