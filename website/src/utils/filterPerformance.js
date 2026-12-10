import { witaDateKey } from "./format.js"

// Filter Performance Evaluation, computed with the method of thesis Table 12.
//
// rows: readings of the selected period and sessions, oldest → newest.
// FILTERED is not read from the stored record: the Kalman Filter is run again
// over the RAW readings of these rows, with the same algorithm, Q, R, x0 =
// first reading and P0 = 1 as the Node-RED "Kalman Filter" node, and its
// output is used at full precision (no rounding to 2 decimals). The stored
// FILTERED values and the Node-RED filter are left unchanged.
//
//  SD         population standard deviation (divide by n) over every row with
//             a RAW value — the method that reproduces the reference results.
//  SD reduction (%)          = (SD raw − SD filtered) / SD raw × 100
//  Fluctuation               = mean |x[i] − x[i−1]| of consecutive readings
//             of the same device, observation session and WITA date. Pairs
//             are never formed across a session or day break, nor across a
//             reading where the RAW value is missing.
//  Fluctuation reduction (%) = (F raw − F filtered) / F raw × 100
//
// A value that cannot be computed (no data, division by zero) is null.

const isNum = (v) => typeof v === "number" && Number.isFinite(v)

// Same values as the Node-RED "Kalman Filter" function node.
const KALMAN_Q = { ph: 0.01, tds: 10, turbidity: 0.1 }
const KALMAN_R = { ph: 0.1, tds: 20, turbidity: 1 }

// Scalar Kalman Filter, step for step as in the Node-RED node, without the
// final rounding of its output.
function kalmanFilter(key) {
  const Q = KALMAN_Q[key]
  const R = KALMAN_R[key]
  let state = null
  let P = 1
  return (measurement) => {
    if (state === null) state = measurement
    P = P + Q
    const K = P / (P + R)
    state = state + K * (measurement - state)
    P = (1 - K) * P
    return state
  }
}

function populationSd(values) {
  if (!values.length) return null
  let mean = 0
  for (const v of values) mean += v
  mean /= values.length
  let sum = 0
  for (const v of values) sum += (v - mean) ** 2
  return Math.sqrt(sum / values.length)
}

const reduction = (raw, filtered) => (isNum(raw) && isNum(filtered) && raw > 0 ? ((raw - filtered) / raw) * 100 : null)

export function computeFilterPerformance(rows, parameter) {
  const raws = []
  const filtereds = []
  let fluctRaw = 0
  let fluctFiltered = 0
  let steps = 0
  let prev = null
  let prevGroup = null
  const filter = kalmanFilter(parameter.key)

  for (const r of rows) {
    const raw = r[parameter.rawKey]
    const group = `${r.device_id ?? ""}|${r.session ?? ""}|${witaDateKey(r.timestamp)}`
    if (!isNum(raw)) {
      prev = null // never bridge a missing value
      continue
    }
    const filtered = filter(raw)
    raws.push(raw)
    filtereds.push(filtered)
    if (prev && prevGroup === group) {
      fluctRaw += Math.abs(raw - prev.raw)
      fluctFiltered += Math.abs(filtered - prev.filtered)
      steps += 1
    }
    prev = { raw, filtered }
    prevGroup = group
  }

  const sdRaw = populationSd(raws)
  const sdFiltered = populationSd(filtereds)
  const fRaw = steps ? fluctRaw / steps : null
  const fFiltered = steps ? fluctFiltered / steps : null
  return {
    sdRaw,
    sdFiltered,
    sdReduction: reduction(sdRaw, sdFiltered),
    fluctRaw: fRaw,
    fluctFiltered: fFiltered,
    fluctReduction: reduction(fRaw, fFiltered),
  }
}
