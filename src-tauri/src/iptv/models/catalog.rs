use super::{Category, Channel, IptvStatistics, Movie, Series};

#[derive(Debug)]
pub struct Catalog {
    pub live_categories: Vec<Category>,
    pub movie_categories: Vec<Category>,
    pub series_categories: Vec<Category>,

    pub channels: Vec<Channel>,
    pub movies: Vec<Movie>,
    pub series: Vec<Series>,
}

impl Catalog {
    pub fn statistics(&self) -> IptvStatistics {
        IptvStatistics {
            channels: self.channels.len(),
            movies: self.movies.len(),
            series: self.series.len(),
        }
    }

    pub fn total_items(&self) -> usize {
        self.channels.len() + self.movies.len() + self.series.len()
    }

    pub fn total_categories(&self) -> usize {
        self.live_categories.len() + self.movie_categories.len() + self.series_categories.len()
    }
}
