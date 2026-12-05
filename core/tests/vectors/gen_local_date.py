# Генерирует local_date.json: python3 -I core/tests/vectors/gen_local_date.py > core/tests/vectors/local_date.json
# Независимый оракул: ожидаемые даты считает zoneinfo из Python.
import json, sys
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

def ms(iso):
    return int(datetime.fromisoformat(iso).timestamp() * 1000)

def expect(moment_ms, tz, day_start):
    h, m = map(int, day_start.split(":"))
    wall = datetime.fromtimestamp(moment_ms / 1000, tz=ZoneInfo(tz)).replace(tzinfo=None)
    return (wall - timedelta(hours=h, minutes=m)).date().isoformat()

cases = [
 ("R-TIME-2: суббота 01:30 при границе 04:00 засчитывается в пятницу", "2026-11-28T01:30:00+03:00", "Europe/Moscow", "04:00"),
 ("ровно граница дня — уже новый день", "2026-11-28T04:00:00+03:00", "Europe/Moscow", "04:00"),
 ("за миллисекунду до границы — ещё вчера", "2026-11-28T03:59:59.999+03:00", "Europe/Moscow", "04:00"),
 ("граница 00:00 — обычная календарная дата", "2026-11-28T00:00:00+03:00", "Europe/Moscow", "00:00"),
 ("граница 23:59 почти целиком сдвигает день назад", "2026-11-28T23:58:00+03:00", "Europe/Moscow", "23:59"),
 ("переход на летнее время: 03:30 после прыжка ещё до границы 04:00", "2026-03-29T03:30:00+02:00", "Europe/Berlin", "04:00"),
 ("переход на летнее время: граница 02:30 попадает в пропущенный час", "2026-03-29T03:00:00+02:00", "Europe/Berlin", "02:30"),
 ("переход на зимнее время: первое 01:30", "2026-11-01T01:30:00-04:00", "America/New_York", "04:00"),
 ("переход на зимнее время: второе 01:30", "2026-11-01T01:30:00-05:00", "America/New_York", "04:00"),
 ("R-TIME-3: тот же момент в UTC+14", "2026-06-15T12:00:00+00:00", "Pacific/Kiritimati", "00:00"),
 ("R-TIME-3: тот же момент в UTC-11", "2026-06-15T12:00:00+00:00", "Pacific/Pago_Pago", "00:00"),
 ("смещение +05:30", "2026-01-01T03:45:00+05:30", "Asia/Kolkata", "04:00"),
 ("смещение +05:45", "2026-01-01T04:10:00+05:45", "Asia/Kathmandu", "04:00"),
 ("история пояса: Москва в 2013 году жила в UTC+4", "2013-06-01T20:30:00+00:00", "Europe/Moscow", "00:00"),
 ("UTC", "2026-11-28T12:00:00+00:00", "UTC", "04:00"),
 ("момент до 1970 года", "1969-12-31T23:00:00+00:00", "UTC", "00:00"),
 ("31 декабря через границу дня в новогоднюю ночь", "2027-01-01T02:00:00+03:00", "Europe/Moscow", "04:00"),
]
out = []
for name, iso, tz, ds in cases:
    m = ms(iso)
    out.append({"name": name, "moment": iso, "moment_ms": m, "timezone": tz, "day_start": ds, "expect": expect(m, tz, ds)})
out += [
 {"name": "неизвестный пояс", "moment_ms": 0, "timezone": "Mars/Olympus_Mons", "day_start": "04:00", "expect_error": "invalid_timezone"},
 {"name": "смещение вместо имени IANA", "moment_ms": 0, "timezone": "+03:00", "day_start": "04:00", "expect_error": "invalid_timezone"},
 {"name": "граница без ведущего нуля", "moment_ms": 0, "timezone": "UTC", "day_start": "4:00", "expect_error": "invalid_day_start"},
 {"name": "граница 24:00", "moment_ms": 0, "timezone": "UTC", "day_start": "24:00", "expect_error": "invalid_day_start"},
 {"name": "момент за пределами календаря", "moment_ms": 9223372036854775807, "timezone": "UTC", "day_start": "04:00", "expect_error": "moment_out_of_range"},
]
json.dump({"function": "local_date", "rules": ["R-TIME-1", "R-TIME-2", "R-TIME-3"],
           "oracle": "Python zoneinfo, core/tests/vectors/gen_local_date.py",
           "cases": out}, sys.stdout, ensure_ascii=False, indent=2)
print()
