// Sensor Accuracy Evaluation shown on the Kalman Analysis page: results of
// the sensor test against reference instruments. They are entered as
// reported (kept as text, so nothing is re-rounded) and are NOT recalculated
// from the monitoring data.
// Measurement unit of each parameter as shown on the Kalman Analysis page.
export const PARAMETER_UNIT = { ph: "pH", tds: "ppm", turbidity: "NTU" }

export const SENSOR_ACCURACY = [
  { key: "ph", label: "pH", unit: "pH", accuracy: "98.39%", mae: "0.104", rmse: "0.123" },
  { key: "tds", label: "TDS", unit: "ppm", accuracy: "97.01%", mae: "7.800", rmse: "9.420" },
  { key: "turbidity", label: "Turbidity", unit: "NTU", accuracy: "94.73%", mae: "0.618", rmse: "1.175" },
]
