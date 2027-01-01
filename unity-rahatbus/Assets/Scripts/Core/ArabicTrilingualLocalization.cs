using System.Collections.Generic;

namespace RahatBus
{
    /// <summary>
    /// Trilingual (Arabic default, Hebrew, English) dictionary + lightweight Arabic/Hebrew visual presentation shaper
    /// so Unity UI renders connected Arabic calligraphy ("حافلات رهط") and Hebrew ("אוטובוסי רהט") cleanly without external paid plugins.
    /// </summary>
    public static class RahatLoc
    {
        private static readonly Dictionary<string, string[]> Table = new Dictionary<string, string[]>
        {
            { "title",       new[] { "حافلات رهط", "אוטובוסי רהט", "RAHAT BUS 3D" } },
            { "subtitle",    new[] { "سباق شوارع رهط والنقب ثلاثي الأبعاد", "מירוץ רחובות רהט והנגב בתלת-ממד", "3D Rahat & Negev Street Bus Racing" } },
            { "guest_play",  new[] { "ادخل كضيف وابدأ السباق", "היכנס כאורח והתחל במירוץ", "Play as Guest" } },
            { "apple_login", new[] { "تسجيل الدخول عبر Apple", "התחבר עם Apple", "Sign in with Apple" } },
            { "google_login",new[] { "تسجيل الدخول عبر Google", "התחבר עם Google", "Sign in with Google" } },
            { "start_race",  new[] { "انطلق في شوارع رهط!", "צא לרחובות רהט!", "RACE RAHAT STREETS!" } },
            { "buy_bus",     new[] { "شراء الحافلة", "רכוש אוטובוס", "UNLOCK BUS" } },
            { "nitro",       new[] { "نيترو 🔥", "ניטרו 🔥", "NITRO 🔥" } },
            { "crash_title", new[] { "أوبس! اصطدمت في دوار رهط 😂🐪", "אופס! התנגשת בכיכר רהט 😂🐪", "OOPS! Rahat Roundabout Crash 😂🐪" } },
            { "crash_camel", new[] { "الجمل أخذ حق الأولوية في الطريق!", "הגמל לקח זכות קדימה בכביש!", "The camel took the right of way!" } },
            { "crash_police",new[] { "انتبه! دورية משמר הגבול أغلقت المسار!", "שים לב! ניידת מג\"ב חסמה את הנתיב!", "Watch out! Border Patrol blocked the lane!" } },
            { "retry",       new[] { "إعادة السباق فوراً", "נסה שוב מיד", "RACE AGAIN" } },
            { "garage",      new[] { "كراج الحافلات", "מוסך אוטובוסים", "BUS GARAGE" } },
            { "score",       new[] { "النقاط", "ניקוד", "SCORE" } },
            { "coins",       new[] { "العملات", "מטבעות", "COINS" } },
            { "prestige",    new[] { "الهيبة", "יוקרה", "PRESTIGE" } },
            { "admin_web",   new[] { "لوحة التحكم /admin", "פאנל ניהול /admin", "Admin Panel /admin" } }
        };

        public static string Get(string key, GameLang lang)
        {
            if (!Table.TryGetValue(key, out var arr)) return key;
            int idx = (int)lang;
            string raw = arr[idx >= 0 && idx < arr.Length ? idx : 0];
            return (lang == GameLang.Ar || lang == GameLang.He) ? ShapeRtlLine(raw) : raw;
        }

        // Presentation-form mapper for common Arabic glyphs + visual RTL token ordering for Unity uGUI/TMP
        private static readonly Dictionary<char, char[]> ArabicForms = new Dictionary<char, char[]>
        {
            // isolated, final, initial, medial
            { 'ا', new[] { '\uFE8D', '\uFE8E', '\uFE8D', '\uFE8E' } },
            { 'أ', new[] { '\uFE83', '\uFE84', '\uFE83', '\uFE84' } },
            { 'إ', new[] { '\uFE87', '\uFE88', '\uFE87', '\uFE88' } },
            { 'آ', new[] { '\uFE81', '\uFE82', '\uFE81', '\uFE82' } },
            { 'ب', new[] { '\uFE8F', '\uFE90', '\uFE91', '\uFE92' } },
            { 'ت', new[] { '\uFE95', '\uFE96', '\uFE97', '\uFE98' } },
            { 'ث', new[] { '\uFE99', '\uFE9A', '\uFE9B', '\uFE9C' } },
            { 'ج', new[] { '\uFE9D', '\uFE9E', '\uFE9F', '\uFEA0' } },
            { 'ح', new[] { '\uFEA1', '\uFEA2', '\uFEA3', '\uFEA4' } },
            { 'خ', new[] { '\uFEA5', '\uFEA6', '\uFEA7', '\uFEA8' } },
            { 'د', new[] { '\uFEA9', '\uFEAA', '\uFEA9', '\uFEAA' } },
            { 'ذ', new[] { '\uFEAB', '\uFEAC', '\uFEAB', '\uFEAC' } },
            { 'ر', new[] { '\uFEAD', '\uFEAE', '\uFEAD', '\uFEAE' } },
            { 'ز', new[] { '\uFEAF', '\uFEB0', '\uFEAF', '\uFEB0' } },
            { 'س', new[] { '\uFEB1', '\uFEB2', '\uFEB3', '\uFEB4' } },
            { 'ش', new[] { '\uFEB5', '\uFEB6', '\uFEB7', '\uFEB8' } },
            { 'ص', new[] { '\uFEB9', '\uFEBA', '\uFEBB', '\uFEBC' } },
            { 'ض', new[] { '\uFEBD', '\uFEBE', '\uFEBF', '\uFEC0' } },
            { 'ط', new[] { '\uFEC1', '\uFEC2', '\uFEC3', '\uFEC4' } },
            { 'ظ', new[] { '\uFEC5', '\uFEC6', '\uFEC7', '\uFEC8' } },
            { 'ع', new[] { '\uFEC9', '\uFECA', '\uFECB', '\uFECC' } },
            { 'غ', new[] { '\uFECD', '\uFECE', '\uFECF', '\uFED0' } },
            { 'ف', new[] { '\uFED1', '\uFED2', '\uFED3', '\uFED4' } },
            { 'ق', new[] { '\uFED5', '\uFED6', '\uFED7', '\uFED8' } },
            { 'ك', new[] { '\uFED9', '\uFEDA', '\uFEDB', '\uFEDC' } },
            { 'ل', new[] { '\uFEDD', '\uFEDE', '\uFEDF', '\uFEE0' } },
            { 'م', new[] { '\uFEE1', '\uFEE2', '\uFEE3', '\uFEE4' } },
            { 'ن', new[] { '\uFEE5', '\uFEE6', '\uFEE7', '\uFEE8' } },
            { 'ه', new[] { '\uFEE9', '\uFEEA', '\uFEEB', '\uFEEC' } },
            { 'ة', new[] { '\uFE93', '\uFE94', '\uFE93', '\uFE94' } },
            { 'و', new[] { '\uFEED', '\uFEEE', '\uFEED', '\uFEEE' } },
            { 'ؤ', new[] { '\uFE85', '\uFE86', '\uFE85', '\uFE86' } },
            { 'ي', new[] { '\uFEF1', '\uFEF2', '\uFEF3', '\uFEF4' } },
            { 'ى', new[] { '\uFEEF', '\uFEF0', '\uFEEF', '\uFEF0' } },
            { 'ئ', new[] { '\uFE89', '\uFE8A', '\uFE8B', '\uFE8C' } }
        };

        private static readonly HashSet<char> NonForwardConnectors = new HashSet<char>
        {
            'ا', 'أ', 'إ', 'آ', 'د', 'ذ', 'ر', 'ز', 'و', 'ؤ', 'ة', 'ى'
        };

        public static string ShapeRtlLine(string input)
        {
            if (string.IsNullOrEmpty(input)) return input;
            var shaped = new List<char>(input.Length);
            for (int i = 0; i < input.Length; i++)
            {
                char c = input[i];
                if (!ArabicForms.TryGetValue(c, out var forms))
                {
                    shaped.Add(c);
                    continue;
                }
                bool prevConnects = i > 0 && ArabicForms.ContainsKey(input[i - 1]) && !NonForwardConnectors.Contains(input[i - 1]);
                bool nextConnects = !NonForwardConnectors.Contains(c) && (i + 1 < input.Length) && ArabicForms.ContainsKey(input[i + 1]);

                int formIndex = 0;
                if (prevConnects && nextConnects) formIndex = 3;
                else if (!prevConnects && nextConnects) formIndex = 2;
                else if (prevConnects && !nextConnects) formIndex = 1;
                shaped.Add(forms[formIndex]);
            }
            shaped.Reverse();
            return new string(shaped.ToArray());
        }
    }
}
