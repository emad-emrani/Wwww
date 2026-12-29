# Metroline 3D Bus Simulator (iOS Xcode + Playable 3D Browser Game + Mobile Admin)

مشروع متكامل يجمع في مستودع واحد:
1. **لعبة ثلاثية الأبعاد تعمل مباشرة في المتصفح (Three.js WebGL):** يمكنك تجربتها ومشاهدتها فوراً من متصفح الآيفون أو الحاسوب بمنظور الشخص الثالث مع الحافلتين باللون **الرصاصي المعدني** (`#9EA6AE` و `#A8B0B8`)، الأقواس الخضراء والزرقاء، وقفل مقاس الشعار الفيزيائي (`1.45 متر`).
2. **لوحة تحكم إدارية متوافقة مع الهاتف (RTL Mobile Admin):** متصلة مباشرة بلعبة المتصفح وتصدر JSON مطابق لتطبيق الآيفون و Firebase، تتيح إضافة حافلات جديدة، رفع رسومات وشعارات `PNG` شفافة، والتحكم بإعلانات `Google AdMob`.
3. **مشروع الآيفون الأصلي الكامل (`ios-app/` — SwiftUI + SceneKit):** جاهز لمتجر `App Store` مع `Sign in with Apple`، `Game Center`، `StoreKit 2`، حذف الحساب، وملف `PrivacyInfo.xcprivacy`.
4. **نشر تلقائي إلى GitHub Pages + جاهزية فورية لـ Vercel (`vercel.json`).**

---

## روابط المشاهدة والتشغيل من المتصفح

- **عبر GitHub Pages:** يتم نشر اللعبة ولوحة التحكم تلقائياً عبر GitHub Actions إلى:
  `https://<YOUR_GITHUB_USERNAME>.github.io/<REPO_NAME>/`
  ولفتح لوحة التحكم مباشرة أضف `#admin` لنهاية الرابط.
- **عبر Vercel:** اربط هذا المستودع مباشرة في Vercel بدون تغيير أي إعدادات (ملف `vercel.json` مضبوط في الجذر).
