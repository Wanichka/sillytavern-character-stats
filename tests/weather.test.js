import test from 'node:test';
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { weatherIcon } from '../weather.js';
import { ICON_FILES } from '../icons.js';
import { replay } from '../core.js';
import { defaults } from '../storage.js';

const cases = [
    ['Яркое солнце снаружи, сухая каменная прохлада и лёгкий сквозняк с гавани внутри лавки ☀️ 🌬️', '11:12', 'sun'],
    ['Ясно', '05:59', 'moon'],
    ['Ясно', '06:00', 'sun'],
    ['Ясно', '19:59', 'sun'],
    ['Ясно', '20:00', 'moon'],
    ['Clear', '12:00 AM', 'moon'],
    ['Clear', '12:00 PM', 'sun'],
    ['Ясная лунная ночь', '15:00', 'moon'],
    ['Солнечно', '22:40', 'sun'],
    ['Переменная облачность', '12:00', 'cloud-sun'],
    ['Облачно с прояснениями', '23:00', 'cloud-moon'],
    ['Пасмурно, без дождя', '12:00', 'cloud'],
    ['Сильный ветер и морось', '', 'rain'],
    ['Ночью сильный ливень и гроза', '', 'storm'],
    ['Мокрый снег с дождём', '06:00', 'snow'],
    ['Густой туман у самой воды', '11:00', 'fog'],
    ['Порывистый ветер', '11:00', 'wind'],
    ['🌙', '', 'moon'],
    ['🌧️', '', 'rain'],
    ['🌤️', '10:00', 'cloud-sun'],
    ['🌫️', '', 'fog'],
    ['⛈️', '', 'storm'],
    ['🌨️', '', 'snow'],
    ['Дождь закончился, ясно', '10:00', 'sun'],
    ['Солнечно, гроза к вечеру', '13:00', 'sun'],
    ['После ночного дождя, облачно', '13:00', 'cloud'],
    ['Туман рассеялся, светит солнце', '11:15', 'sun'],
    ['Heavy rain, thunder and lightning', '22:15', 'storm'],
    ['No rain, partly cloudy', '10:00 PM', 'cloud-moon'],
    ['Rain has stopped, clear skies', '21:00', 'moon'],
    ['Snow showers', '', 'snow'],
    ['Cloudless, a mild breeze', '14:45', 'sun'],
    ['Сухо и тихо, +20 градусов', '08:00', 'thermometer'],
    ['None', undefined, 'thermometer'],
];

for (const [text, time, expected] of cases) {
    test('weather: ' + text + ' / ' + time, () => assert.equal(weatherIcon(text, time), expected));
}

test('every weather glyph has a local SVG', async () => {
    for (const name of new Set(cases.map(row => row[2]))) {
        assert.ok(ICON_FILES[name], name);
        await access(new URL('../' + ICON_FILES[name], import.meta.url));
    }
});

test('a clock-only update changes the icon and leaves the description intact', () => {
    const chat = ['<time>15:00</time><weather>Ясно</weather>', '<time>23:00</time>']
        .map(block => ({ mes: '<general_stats>' + block + '</general_stats>' }));
    for (const [count, icon] of [[1, 'sun'], [2, 'moon']]) {
        const { scene } = replay(chat.slice(0, count), defaults(), {}, 'User');
        assert.equal(scene.weather.value, 'Ясно');
        assert.equal(weatherIcon(scene.weather.value, scene.time.value), icon);
    }
});
