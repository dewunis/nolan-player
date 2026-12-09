use serde::Deserialize;

#[derive(Debug, Clone, Copy, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SurfaceBounds {
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
    pub scale_factor: f64,
}

#[derive(Debug, Clone, Copy)]
pub(super) struct PhysicalBounds {
    pub x: i32,
    pub y: i32,
    pub width: i32,
    pub height: i32,
}

impl SurfaceBounds {
    pub(super) fn to_physical(self) -> Result<PhysicalBounds, String> {
        let values = [self.x, self.y, self.width, self.height, self.scale_factor];

        if values.iter().any(|value| !value.is_finite()) {
            return Err("Dimensions de surface invalides.".into());
        }

        if self.width <= 0.0 || self.height <= 0.0 || self.scale_factor <= 0.0 {
            return Err("Dimensions de surface invalides.".into());
        }

        let convert = |value: f64| -> Result<i32, String> {
            let physical = (value * self.scale_factor).round();

            if !physical.is_finite() || physical < i32::MIN as f64 || physical > i32::MAX as f64 {
                return Err("Coordonnée de surface invalide.".into());
            }

            Ok(physical as i32)
        };

        Ok(PhysicalBounds {
            x: convert(self.x)?,
            y: convert(self.y)?,
            width: convert(self.width)?.max(1),
            height: convert(self.height)?.max(1),
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn convert_standard_dpi() {
        let bounds = SurfaceBounds {
            x: 100.0,
            y: 80.0,
            width: 640.0,
            height: 360.0,
            scale_factor: 1.0,
        }
        .to_physical()
        .unwrap();

        assert_eq!(bounds.x, 100);
        assert_eq!(bounds.y, 80);
        assert_eq!(bounds.width, 640);
        assert_eq!(bounds.height, 360);
    }

    #[test]
    fn convert_high_dpi() {
        let bounds = SurfaceBounds {
            x: 100.0,
            y: 80.0,
            width: 640.0,
            height: 360.0,
            scale_factor: 1.5,
        }
        .to_physical()
        .unwrap();

        assert_eq!(bounds.x, 150);
        assert_eq!(bounds.y, 120);
        assert_eq!(bounds.width, 960);
        assert_eq!(bounds.height, 540);
    }

    #[test]
    fn reject_invalid_dimensions() {
        let result = SurfaceBounds {
            x: 0.0,
            y: 0.0,
            width: -100.0,
            height: 360.0,
            scale_factor: 1.0,
        }
        .to_physical();

        assert!(result.is_err());
    }

    #[test]
    fn reject_non_finite_dimensions() {
        let result = SurfaceBounds {
            x: f64::NAN,
            y: 0.0,
            width: 640.0,
            height: 360.0,
            scale_factor: 1.0,
        }
        .to_physical();

        assert!(result.is_err());
    }
}
