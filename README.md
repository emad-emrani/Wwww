# حافلات رهط 3D — RAHATBUS (Unity 6 URP + لوحة تحكم الجوال `/admin` + Supabase)

نسخة محرك **Unity 6 (Universal Render Pipeline - URP)** عالية الدقة البصرية والمطابقة لرسومات شوارع مدينة رهط وقت الغروب الذهبي، مربوطة سحابياً بنفس قاعدة بيانات **Supabase** ولوحة التحكم المحمية **`/admin`** من الجوال!

## هيكل المستودع الموحّد
1. **`unity-rahatbus/` (محرك اللعب الأساسي — Unity 6000.0 LTS URP)**:
   - إضاءة **Linear HDR Golden-Hour** صحراوية دافئة، ضباب أفقي، ظلال ناعمة، وانعكاسات PBR معدنية على الحافلة والزجاج والأسفلت مع أشجار النخيل وبيوت رهط الحجرية.
   - تحميل مجسمات **`.glb`** الحقيقية مباشرة عبر حزمة `glTFast` من `Assets/StreamingAssets/Models/` أو من روابط **Supabase Storage** التي ترفعها من جوالك في `/admin` بدون الحاجة لإعادة بناء اللعبة!
   - شاشات عمودية (Portrait 9:16 متوافقة مع iPhone 18 Pro Max Safe Area): شاشة دخول بالخط العربي الأصفر والأبيض، كراج الحافلات، أزرار التوجيه والنيترو المشتعل، وشاشة الاصطدام الفكاهية (الجمل، حاجز التفتيش، مركبة משמר הגבול، حادث السير).
2. **`src/` (لوحة التحكم السحابية `/admin` + معاينة المتصفح السريعة على Vercel)**:
   - محمية برمز المشرف السري (الافتراضي: `2027`) أو حساب Supabase Auth.
   - أي حافلة أو عائق أو ملف `.glb` أو تعديل نقاط تضيفه في `/admin` ينعكس مباشرة داخل لعبة **Unity** على iOS وAndroid!
3. **`.github/workflows/rahatbus-unity-urp.yml` (البناء السحابي بدون جهاز Mac)**:
   - يبني لوحة التحكم والويب تلقائياً، ويبني حزم **Unity Android APK** ومشروع **Unity iOS Xcode Archive** و**Unity WebGL** عبر سحابة GitHub Actions (`game-ci/unity-builder@v4`) فور إضافة رخصة Unity المجانية (`UNITY_LICENSE`) في Secrets.

## تفعيل بناء Unity السحابي المجاني على GitHub Actions (بدون Mac)
لبناء ملف الـ APK ونسخة iOS من محرك Unity عبر السحابة، أضف في مستودعك (`Settings -> Secrets and variables -> Actions`) المفاتيح الثلاثة المجانية لحساب Unity Personal:
- `UNITY_EMAIL`: بريد حسابك في Unity.
- `UNITY_PASSWORD`: كلمة مرور حساب Unity.
- `UNITY_LICENSE`: محتوى ملف الرخصة المجانية `.ulf` (وحتى قبل إضافتها، سيعمل سير العمل بنجاح لتوليد مشروع Unity الكامل وبناء لوحة `/admin` وتخطي خطوة ترخيص Unity تلقائياً بدون فشل!).
