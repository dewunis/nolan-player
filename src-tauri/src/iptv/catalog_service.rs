use super::{
    client::XtreamClient,
    models::{Catalog, Category, Channel, Movie, Series},
};

pub struct CatalogService;

impl CatalogService {
    pub async fn get_channels(client: &XtreamClient) -> Result<Vec<Channel>, String> {
        client.request_as(Some("get_live_streams")).await
    }

    pub async fn get_movies(client: &XtreamClient) -> Result<Vec<Movie>, String> {
        client.request_as(Some("get_vod_streams")).await
    }

    pub async fn get_series(client: &XtreamClient) -> Result<Vec<Series>, String> {
        client.request_as(Some("get_series")).await
    }

    pub async fn get_live_categories(client: &XtreamClient) -> Result<Vec<Category>, String> {
        client.request_as(Some("get_live_categories")).await
    }

    pub async fn get_movie_categories(client: &XtreamClient) -> Result<Vec<Category>, String> {
        client.request_as(Some("get_vod_categories")).await
    }

    pub async fn get_series_categories(client: &XtreamClient) -> Result<Vec<Category>, String> {
        client.request_as(Some("get_series_categories")).await
    }

    pub async fn fetch(client: &XtreamClient) -> Result<Catalog, String> {
        let (live_categories, movie_categories, series_categories) = tokio::try_join!(
            Self::get_live_categories(client),
            Self::get_movie_categories(client),
            Self::get_series_categories(client),
        )?;

        let (channels, movies, series) = tokio::try_join!(
            Self::get_channels(client),
            Self::get_movies(client),
            Self::get_series(client),
        )?;

        Ok(Catalog {
            live_categories,
            movie_categories,
            series_categories,
            channels,
            movies,
            series,
        })
    }
}
