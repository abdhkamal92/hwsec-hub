القراءة دي بتفترض إنك تقدر تقرا code شوية بس عمرك ما شحنت software. بتشرح السوفتوير بيتبني إزاي، وكود الغرب بيدخل منين، والطريق ده بيتهاجم ويتحمي إزاي.

## نبدأ من الصفر
الـ **source code** نص بيكتبه ناس. والـ **build** بيحوله لحاجة بتشتغل اسمها **artifact**: executable أو package أو firmware image. بلغة الشرايح: الـ source هو الـ RTL، والـ build هو الـ synthesis والـ place and route. العميل بياخد الـ artifact بس.

**Git** بيخزن الـ source وتاريخه. الـ **repository** فيه الملفات، والـ **commit** لقطة محفوظة اسمها hash من محتواها ومن اللي قبلها، والـ **branch** خط شغل، والـ **pull request** بيعرض تغيير للمراجعة قبل الدمج. اسم الكاتب في الـ commit نص عادي، والإمضاء بس هو اللي بيربطه بـ key.

الـ **dependency** مكتبة حد تاني برنامجك بيستخدمها، بتتنزل من **registry**. والمكتبات ليها مكتبات (**transitive**)، فاختياراتك القليلة بتبقى code كتير متثبت، وكله شغال بصلاحيات برنامجك.

**CI/CD** سيرفر بيبني ويختبر وساعات ينشر تلقائي بعد كل تغيير. وعشان ينشر معاه secrets: مفاتيح إمضاء و tokens وصلاحيات deployment.

الـ **software supply chain** هي كل ده مع بعض: ناس و code ومكتبات وأدوات وأجهزة build وتوزيع.

## بتتهاجم فين
| المكان | الهجوم | مثال |
| اسم الـ package | اسم شبه الأصلي بيصطاد غلطة كتابة | typosquatting |
| الـ maintainer | حساب مسروق بينشر update خبيث | account takeover |
| المشروع | مساهم صبور يكسب الثقة ويزرع backdoor | XZ Utils, CVE-2024-3094 |
| مكتبة مشتركة | bug بريء بيوصل لآلاف المنتجات | Log4j, CVE-2021-44228 |
| الـ build system | code بيتضاف أثناء الـ build والـ source نضيف | SolarWinds, 2020 |
| الـ repository | secret اتعمله commit واتنسخ | API keys مسربة |

## الدفاعات وحدودها
**Pin and verify.** الـ lock file بيسجل النسخ والـ hashes بالظبط. بس مش بيقولك إن النسخة دي كويسة.

**SBOM.** قايمة machine-readable بالمكونات والنسخ والموردين. بتجاوب "هو إحنا بنستخدمها؟ وفين؟" ومش بتقول المكون آمن ولا لأ.

**Provenance and signing.** سجل ممضي: أنهي source وأنهي builder وإمتى. SLSA بيرتب الضمان: Build level 1 الـ provenance موجود، level 2 منصة build مستضافة هي اللي بتطلعه وتمضيه، level 3 المنصة متحصنة ضد التلاعب بين الـ builds. الإمضاء بيثبت المصدر مش الجودة، وبينفع بس لو حد اتأكد منه.

**Secrets.** خليها في secret manager وادي كل job token قصير العمر. أي secret وصل لـ repository اعتبره اتسرق: الغيه وغيره الأول، وبعدين نضف التاريخ.

**الناس والصلاحيات.** MFA للـ maintainers، ومراجعة من حد غير الكاتب، وأقل صلاحيات للـ pipeline.

## في الـ hardware
الشريحة ليها نفس السلسلة: IP blocks مرخصة، وأدوات EDA وسكريبتاتها، والمصنع، وبيوت الاختبار، والـ firmware. وجرد نسخ الـ IP والأدوات مفيد لنفس سبب الـ SBOM.

## المراجع
- SLSA specification: https://slsa.dev/spec/v1.2/
- CISA on SBOM: https://www.cisa.gov/sbom
- OpenSSF on the XZ backdoor: https://openssf.org/blog/2024/03/30/xz-backdoor-cve-2024-3094/

## Exercise
مشروعك فيه 8 direct dependencies، وكل واحدة بتجيب في المتوسط 6 غيرها، من غير تكرار.
1. كام third-party package متثبتة؟
2. اتنشرت ثغرة في package غير مباشرة. محتاج تعرف إيه خلال ساعة، وإيه اللي يديك ده؟
3. زميلك عمل commit لـ cloud key امبارح ومسحه النهارده. اكتب أول خطوتين.

## Solution
1. 8 + 8 × 6 = 56.
2. هل هي في أي منتج، وأنهي نسخة، وأنهي direct dependency بتجيبها. الـ SBOM أو lock file بشجرة الـ dependencies بيجاوب.
3. الغي الـ key واعمل واحد جديد، وبعدين راجع الـ cloud logs على استخدام القديم. تنضيف التاريخ ييجي بعدين.
