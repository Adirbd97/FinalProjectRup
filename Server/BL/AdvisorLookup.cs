using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace FinalProjectRina.Server.BL;

internal static class AdvisorLookup
{
    private sealed record Translation(string Hebrew, string Arabic);
    private static readonly Lazy<Dictionary<string, Translation>> Translations = new(() =>
        JsonSerializer.Deserialize<Dictionary<string, Translation>>(
            File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "BL", "ArabicFacts.json"))) ?? new());

    // Match the subject AND what the visitor asks about before quoting a single record.
    private static string? Category(string question, string previous)
    {
        static bool Matches(string text, string pattern) => Regex.IsMatch(text, pattern, RegexOptions.IgnoreCase);
        bool Has(string pattern) => Matches(question, pattern);
        const string fees = @"שכר\s+(?:ה)?לימוד|עולה\s+(?:ה)?תואר|تكلف[ةه]|رسوم";
        const string library = @"ספרי+ה|مكتب[ةه]";
        const string housing = @"מעונות|سكن";
        const string cs = @"מדעי\s+(?:ה)?מחשב|علوم\s+(?:ال)?(?:حاسوب|حاسب|كمبيوتر)";
        const string hours = @"שעות|מתי.{0,18}(?:פת[וח]|נסגר)|ساعات|متى";
        const string contact = @"טלפון|קשר|מייל|هاتف|تواصل|اتصال|البريد";
        const string admission = @"קבל[ההת]|להתקבל|דרישות|شروط|القبول";
        bool FollowUp(string subject) => question.Length <= 48 && Matches(previous, subject)
            && !Has(fees + "|" + library + "|" + housing + "|" + cs + "|סיעוד|تمريض|הנדס|هندسة|מלג|منح");
        if (Has(@"מלג|منح") || Has(@"השוו|השווא|ההבדל|قارن|الفرق|עדיף|تنصح|כדאי|ממליץ|ממלי[צץ]ה|اشرح"))
            return null;
        if (Has(@"דמי (?:ה)?הרשמה|رسوم التسجيل")) return "Registration Fees";
        if (Has(fees) || FollowUp(fees))
        {
            if (Has(@"שני|ماجستير")) return "Tuition, Master";
            if (Has(@"מכינ|تحضيري")) return "Tuition, Preparatory";
            if (Has(@"נוספ|إضاف|اضاف")) return "Tuition, Additional Fees";
            if (Has(@"ראשון|بكالوريوس")) return "Tuition, Bachelor";
        }
        if (Has(library) || FollowUp(library))
        {
            if (Has(hours)) return "Library, Hours";
            if (Has(contact)) return "Library, Contact";
            if (Has(@"מאגר|משאבי|ספרים|موارد|كتب")) return "Library, Resources";
        }
        if (Has(housing) || FollowUp(housing))
        {
            if (Has(contact)) return "Housing, Contact";
            if (Has(@"דיר|חדר|شقق|غرف")) return "Housing, Apartment Types";
            if (Has(@"מתקנ|مرافق")) return "Housing, Facilities";
            if (Has(housing) && Has(@"איפה|האם יש|היכן|أين|اين|هل يوجد|هل هناك")) return "Housing, Dormitories";
        }
        if (Has(cs) || FollowUp(cs))
        {
            if (Has(admission)) return "Admissions, Computer Science";
            if (Has(@"התמח|تخصص")) return "Computer Science, Specializations";
        }
        if (Has(@"סיעוד|تمريض") && Has(admission)) return "Admissions, Nursing";
        if (Has(@"הרשמה|הרישום|التسجيل"))
        {
            if (Has(hours) && Has(@"משרד|מזכירות|مكتب")) return "Registration, Office Hours";
            if (Has(@"שלב|איך|כיצד|خطوات|كيف")) return "Registration, Steps";
            if (Has(@"מתי|תקופ|تاريخ|متى|فترة")) return "Registration, Period";
        }
        return null;
    }

    public static string? Answer(string question, string? language, List<DAL.ChatTurn>? history, List<KnowledgeFact> facts)
    {
        static string Normalize(string value) => Regex.Replace(value.Normalize(NormalizationForm.FormD), @"\p{M}", "");
        var previous = history?.LastOrDefault(t => t.Role == "user" && t.Content != question)?.Content ?? "";
        var category = Category(Normalize(question), Normalize(previous));
        if (category == null) return null;
        var matches = facts.Where(f => f.Category.Equals(category, StringComparison.OrdinalIgnoreCase)).Take(2).ToList();
        // Let retrieval and the model reconcile multiple (including administrator-approved) records.
        if (matches.Count != 1) return null;
        var fact = matches[0];
        bool arabic = language?.Contains("Arabic", StringComparison.OrdinalIgnoreCase) == true ||
            language?.Contains("العربية") == true || Regex.IsMatch(question, @"[\u0621-\u064a]");
        if (!arabic) return fact.FactText;
        return Translations.Value.TryGetValue(category, out var row) && row.Hebrew == fact.FactText
            ? row.Arabic : null;
    }
}
