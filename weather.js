// Presentation only: never replace the model's description or consult the device clock.
function nightAt(time) {
    const match = String(time ?? '').match(/(?:^|\D)([01]?\d|2[0-3]):[0-5]\d(?!\d)\s*(am|pm)?/i);
    if (!match) return false;
    let hour = Number(match[1]);
    if (match[2]) hour = hour % 12 + (match[2].toLowerCase() === 'pm' ? 12 : 0);
    return hour >= 20 || hour < 6;
}

// Ignore common negations, past events and forecasts within their own clause.
// The original weather string, including punctuation and emoji, is still rendered verbatim.
const before = /(?:^|[^\p{L}])(?:без|нет|после|к вечеру|к утру|позже|завтра|ожида\p{L}*|возмож\p{L}*|прогноз\p{L}*|не будет|не идет|не видно|no|without|after|chance of|possible|later|tomorrow|expect(?:ed)?)(?:\s+[\p{L}-]+){0,3}\s+$/u;
const after = /^\s+(?:(?:уже|наконец|недавно|давно|has|had|just|is)\s+){0,2}(?:нет|не идет|не видно|скрыл|село|зашло|не ожида|прош[ле]|законч|прекрат|стих|перестал|рассея|кончил|миновал|отступил|ожида|возмож|будет|к вечеру|к утру|завтра|позже|ended|stopped|cleared|passed|over\b|expected|forecast|later|tomorrow)/u;

function present(text, pattern) {
    for (const match of text.matchAll(pattern)) {
        const left = text.slice(Math.max(0, match.index - 96), match.index);
        const end = match.index + match[0].length;
        const right = text.slice(end, end + 96);
        if (!before.test(left) && !after.test(right)) return true;
    }
    return false;
}

export function weatherIcon(weather, time) {
    const text = String(weather ?? '').toLowerCase().replaceAll('ё', 'е').replace(/[\s\u3164\uffa0]+/gu, ' ');
    // More specific conditions take priority over background sky, wind and temperature.
    if (present(text, /(?<!\p{L})(?:гроз(?:[аыеу]|ой|ов\p{L}+)(?!\p{L})|гром(?!\p{L})|гремит гром|молни[яиюей]\p{L}*|thunder\w*|lightning)|⛈|🌩|⚡/gu)) return 'storm';
    if (present(text, /(?<!\p{L})(?:снег(?!ир)\p{L}*|снеж\p{L}*|метел\p{L}*|вьюг\p{L}*|пург\p{L}*|град(?:а|ом)?(?!\p{L})|snow\w*|blizzard|sleet|hail\b)|❄|🌨|☃|⛄/gu)) return 'snow';
    if (present(text, /(?<!\p{L})(?:дожд\p{L}*|лив(?:ень|н\p{L}*)|морос\p{L}*|изморось|rain(?:ing|y|fall|s|storm)?\b|drizzl\w*|downpour|showers?)|🌧|🌦|☔|☂/gu)) return 'rain';
    if (present(text, /(?<!\p{L})(?:туман\p{L}*|дымк\p{L}*|мгл\p{L}*|fog\w*|misty?\b|haz[ey]\b)|🌫/gu)) return 'fog';
    if (present(text, /(?<!\p{L})(?:шторм\p{L}*|ураган\p{L}*|шквал\p{L}*|буря|сильн\p{L}* ветер|сильный порыв|strong winds?|gusty|gale|hurricane|stormy?\b)|🌪/gu)) return 'wind';

    const moon = present(text, /(?<!\p{L})(?:ноч(?:ь|ью|и|н\p{L}+)(?!\p{L})|лун[аныео]\p{L}*|звездн\p{L}*|night\w*|moon\w*)|🌙|🌃|🌌|[🌑-🌘]/gu);
    const sun = present(text, /(?<!\p{L})(?:солнц\p{L}*|солнеч\p{L}*|полден\p{L}*|полуд\p{L}*|день(?!\p{L})|дневн\p{L}*|sun(?:ny|shine|light)?\b|daylight)|☀|🌞/gu);
    const night = moon || (!sun && nightAt(time));
    const partly = present(text, /переменная облачность|редкие облака|легкая облачность|малооблач|облачно с прояснени|partly cloudy|🌤|⛅|🌥/gu);
    if (partly) return night ? 'cloud-moon' : 'cloud-sun';
    if (present(text, /(?<!\p{L})(?:пасмур\p{L}*|затяну\p{L}*|overcast)|☁/gu)) return 'cloud';
    if (present(text, /(?<!\p{L})(?:облак\p{L}*|облач\p{L}*|туч\p{L}*|cloud(?:y|s)?)(?!\p{L})/gu)) {
        return night ? 'cloud-moon' : sun ? 'cloud-sun' : 'cloud';
    }
    if (sun || present(text, /(?<!\p{L})(?:ясн\p{L}*|безоблач\p{L}*|прояснил\p{L}*|clear\b|cloudless)/gu)) return night ? 'moon' : 'sun';
    if (present(text, /(?<!\p{L})(?:ветер\p{L}*|ветр\p{L}*|бриз\p{L}*|wind(?:y|s)?\b|breez\w*)|💨|🌬/gu)) return 'wind';
    return moon ? 'moon' : 'thermometer';
}
