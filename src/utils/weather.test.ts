import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTerceiraWeatherPayload,
  mergeIpmaIntoWeatherPayload,
} from './weather';

test('mergeIpmaIntoWeatherPayload attaches matching daily IPMA data and source tag', () => {
  const base = buildTerceiraWeatherPayload(
    {
      timezone: 'Atlantic/Azores',
      current: {
        temperature_2m: 19,
        wind_speed_10m: 14,
        weather_code: 2,
        cloud_cover: 40,
        precipitation: 0,
      },
      daily: {
        time: ['2026-11-26', '2026-11-27'],
        weather_code: [2, 61],
        temperature_2m_min: [14, 13],
        temperature_2m_max: [20, 18],
        precipitation_probability_max: [20, 75],
        precipitation_sum: [0, 6.2],
        wind_speed_10m_max: [18, 26],
        cloud_cover_mean: [35, 85],
        sunrise: ['2026-11-26T07:35', '2026-11-27T07:36'],
        sunset: ['2026-11-26T17:38', '2026-11-27T17:38'],
      },
    },
    null
  );

  assert.ok(base);

  const merged = mergeIpmaIntoWeatherPayload(
    base,
    {
      dataUpdate: '2026-11-26T07:00:00',
      data: [
        {
          forecastDate: '2026-11-26',
          tMin: '15',
          tMax: '21',
          precipitaProb: '10',
          predWindDir: 'NW',
          idWeatherType: 2,
        },
        {
          forecastDate: '2026-11-27',
          tMin: '14',
          tMax: '18',
          precipitaProb: '80',
          predWindDir: 'SW',
          idWeatherType: 6,
        },
      ],
    },
    {
      2: { pt: 'Céu pouco nublado', en: 'Partly cloudy' },
      6: { pt: 'Aguaceiros', en: 'Showers' },
    }
  );

  assert.deepEqual(merged.sources, ['IPMA', 'Open-Meteo']);
  assert.equal(merged.ipmaUpdatedAt, '2026-11-26T07:00:00');
  assert.equal(merged.daily[0].ipma?.tMinC, 15);
  assert.equal(merged.daily[0].ipma?.tMaxC, 21);
  assert.equal(merged.daily[0].ipma?.precipitaProb, 10);
  assert.equal(merged.daily[0].ipma?.windDirection, 'NW');
  assert.equal(merged.daily[0].ipma?.descriptionPt, 'Céu pouco nublado');
  assert.equal(merged.daily[1].ipma?.descriptionEn, 'Showers');
});
