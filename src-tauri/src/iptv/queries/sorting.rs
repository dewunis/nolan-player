use super::models::{CatalogSortOrder, MediaType};

pub(super) fn resolve_order_by(media_type: MediaType, sort: CatalogSortOrder) -> &'static str {
    match (media_type, sort) {
        // Live TV
        (MediaType::Live, CatalogSortOrder::NameAsc) => "name COLLATE NOCASE ASC, stream_id ASC",

        (MediaType::Live, CatalogSortOrder::NameDesc) => "name COLLATE NOCASE DESC, stream_id ASC",

        (MediaType::Live, CatalogSortOrder::IdAsc) => "stream_id ASC",

        (MediaType::Live, CatalogSortOrder::RatingDesc) => "name COLLATE NOCASE ASC, stream_id ASC",

        // Movies
        (MediaType::Movie, CatalogSortOrder::NameAsc) => "name COLLATE NOCASE ASC, stream_id ASC",

        (MediaType::Movie, CatalogSortOrder::NameDesc) => "name COLLATE NOCASE DESC, stream_id ASC",

        (MediaType::Movie, CatalogSortOrder::RatingDesc) => {
            "CASE
                WHEN rating > 0 AND rating <= 10
                THEN 0
                ELSE 1
             END ASC,
             CASE
                WHEN rating > 0 AND rating <= 10
                THEN rating
                ELSE NULL
             END DESC,
             name COLLATE NOCASE ASC,
             stream_id ASC"
        }

        (MediaType::Movie, CatalogSortOrder::IdAsc) => "stream_id ASC",

        // Series
        (MediaType::Series, CatalogSortOrder::NameAsc) => "name COLLATE NOCASE ASC, series_id ASC",

        (MediaType::Series, CatalogSortOrder::NameDesc) => {
            "name COLLATE NOCASE DESC, series_id ASC"
        }

        (MediaType::Series, CatalogSortOrder::RatingDesc) => {
            "CASE
                WHEN rating > 0 AND rating <= 10
                THEN 0
                ELSE 1
             END ASC,
             CASE
                WHEN rating > 0 AND rating <= 10
                THEN rating
                ELSE NULL
             END DESC,
             name COLLATE NOCASE ASC,
             series_id ASC"
        }

        (MediaType::Series, CatalogSortOrder::IdAsc) => "series_id ASC",
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn default_sort_is_name_ascending() {
        assert_eq!(CatalogSortOrder::default(), CatalogSortOrder::NameAsc);
    }

    #[test]
    fn live_default_order() {
        assert_eq!(
            resolve_order_by(MediaType::Live, CatalogSortOrder::NameAsc,),
            "name COLLATE NOCASE ASC, stream_id ASC"
        );
    }

    #[test]
    fn movie_name_descending_order() {
        assert_eq!(
            resolve_order_by(MediaType::Movie, CatalogSortOrder::NameDesc,),
            "name COLLATE NOCASE DESC, stream_id ASC"
        );
    }

    #[test]
    fn movie_id_order() {
        assert_eq!(
            resolve_order_by(MediaType::Movie, CatalogSortOrder::IdAsc,),
            "stream_id ASC"
        );
    }

    #[test]
    fn series_id_order() {
        assert_eq!(
            resolve_order_by(MediaType::Series, CatalogSortOrder::IdAsc,),
            "series_id ASC"
        );
    }

    #[test]
    fn movie_rating_order() {
        let order = resolve_order_by(MediaType::Movie, CatalogSortOrder::RatingDesc);

        assert!(order.contains("rating"));
        assert!(order.contains("DESC"));
        assert!(order.contains("stream_id ASC"));
    }

    #[test]
    fn series_rating_order() {
        let order = resolve_order_by(MediaType::Series, CatalogSortOrder::RatingDesc);

        assert!(order.contains("rating"));
        assert!(order.contains("DESC"));
        assert!(order.contains("series_id ASC"));
    }

    #[test]
    fn live_rating_order_falls_back_to_name() {
        assert_eq!(
            resolve_order_by(MediaType::Live, CatalogSortOrder::RatingDesc,),
            resolve_order_by(MediaType::Live, CatalogSortOrder::NameAsc,)
        );
    }
}
