بعد الـ login، الـ session هي هويتك. الفيديو ورّاك بتتسرق إزاي. هنا هنشوف كل حماية بتوقف إيه بالظبط، والـ sign-in الحديث بيمشي إزاي خطوة بخطوة، وإزاي hardware key يخلي الـ token المسروق مالوش قيمة.

## تصميمين لنفس الشغلانة
| | Random identifier | Signed token (زي JWT) |
| الـ browser ماسك إيه | رقم مالوش معنى | جملة عليها signature |
| الحقيقة عايشة فين | table على الـ server | جوه الـ token |
| المراجعة | بحث في الـ database | مراجعة signature من غير بحث |
| الإنهاء بدري | امسح السطر | صعب، محتاج deny list أو عمر قصير |
| الغلطة المشهورة | أرقام ممكن تتوقعها | قبول algorithm غلط أو تفويت claims |

الـ identifier محتاج على الأقل 128 bits من cryptographic generator. مع 2^{128} قيمة ومليون session شغالة (2^{20})، التخمين بينجح باحتمال 2^{−108}.

الـ signed token محتاج قارئ أشد. الـ server لازم يثبّت الـ algorithm بنفسه وما يصدقش الـ header بتاع الـ token، ولازم يراجع الـ issuer والـ audience والـ expiry time والـ signature. الـ libraries القديمة كانت بتقبل `alg: none`، أو بتسيب المهاجم يستخدم الـ RSA public key كأنه HMAC secret. الغلطتين جايين من إنك سيبت *الرسالة* تختار هي هتتراجع إزاي، والنمط ده هيظهر تاني في الـ secure boot.

## كل cookie flag بيوقف إيه
- `Secure`: الـ cookie عمرها ما تتبعت على HTTP عادي. بيوقف اللي بيتنصت على الشبكة.
- `HttpOnly`: الـ scripts اللي في الصفحة ما تقدرش تقراها. بيوقف السرقة بـ XSS. ما بيوقفش script إنه *يستخدم* الـ session والصفحة مفتوحة.
- `SameSite=Lax` أو `Strict`: الـ cookie ما بتتبعتش مع أغلب الـ requests اللي مواقع تانية بتبدأها. بيوقف cross-site request forgery، مش هجمات من نفس الـ site.
- اسم بيبدأ بـ `__Host-`: الـ browser بيصر على `Secure`، وعلى path يساوي `/`، ومن غير domain attribute، فـ subdomain عدواني ما يقدرش يزرع cookie.

ولا واحد من دول بينفع ضد malware بينسخ مخزن الـ cookies بتاع الـ browser. دي تجارة الـ infostealers، وهي سبب آخر جزء في الصفحة.

غلطة مشهورة كمان هي *session fixation*: الموقع بيسيب نفس الـ identifier قبل وبعد الـ login، فالمهاجم اللي زرع واحد قبلها بقى شريك في الـ session. دايمًا اعمل identifier جديد لما الصلاحيات تتغير.

## الدخول عن طريق provider تاني
الـ authorization code flow مع PKCE بيمشي كده.

1. الـ app بيعمل `verifier` عشوائي، ويبعت الـ browser للـ provider ومعاه `challenge = SHA-256(verifier)` و `state` عشوائي.
2. المستخدم بيعمل login على صفحة الـ provider نفسه وبيوافق.
3. الـ provider بيرجّع الـ browser لعنوان **متسجل من قبل**، ومعاه `code` لمرة واحدة.
4. الـ app بيبعت الـ `code` والـ `verifier` للـ provider على طول. الـ provider بيعمل hash للـ verifier، ويقارن، ويرجّع الـ tokens.

كل حتة ليها وظيفة واحدة. الـ `state` بيربط الإجابة بالـ browser اللي سأل. المطابقة التامة لعنوان الرجوع بتمنع إن الـ code يوصل لحتة تانية. الـ PKCE بيخلي الـ code المسروق مالوش لازمة من غير الـ verifier. الـ ID token، اللي ضافه OpenID Connect، بيقول *مين* عمل login ولأنهي *app*. أما الـ access token فبيقول بس إيه المسموح يتعمل. واستخدام الـ access token كإثبات هوية غلطة معروفة: token طلع لـ app ممكن يتعمله replay على app تاني.

الـ RFC 9700 بيجمع النصايح الحالية: استخدم الـ code flow مع PKCE لكل client، وابعد عن الـ implicit flow القديم، وطابق عناوين الرجوع بالحرف.

## ربط الـ token بـ key
الـ bearer token زي الكاش. عشان تخليه شيك باسمك، اربطه بـ private key الحرامي ما يقدرش ينسخه.

- **mTLS binding**: الـ token جواه hash الـ certificate بتاع الـ client.
- **DPoP**: كل request شايل إثبات صغير موقّع فيه الـ method والعنوان والوقت، ومعمول بـ key الـ hash بتاعه جوه الـ token.

الحماية قوية على قد مكان تخزين الـ key ده. لو في file، الـ malware بينسخ الاتنين. لو في TPM أو secure element، الـ malware يقدر يستخدم الـ key طول ما هو شغال على الجهاز ده، بس ما يقدرش ياخده معاه. الهجوم بيصغر من "للأبد ومن أي حتة" لـ "دلوقتي ومن هنا"، وده مكسب كبير.

> اسأل سؤالين عن أي session: النسخة المسروقة بتشتغل قد إيه، ومنين؟ التصميم الكويس بيخلي الإجابتين صغيرين.

## الـ Kerberos في فقرة
الـ Kerberos بيحل نفس المشكلة بـ symmetric keys بس. الـ server المركزي بيديك ticket متشفر بالـ key *بتاع الـ service*، ما تقدرش تقراه بس تقدر توصّله، ومعاه session key ليك. الـ service بتفك الـ ticket وتعرف نفس الـ session key. والهجوم المشهور جاي من التصميم نفسه: اللي يسرق الـ key المركزي بتاع التذاكر (`krbtgt`) يقدر يزوّر أي ticket لأي user، وده اسمه "golden ticket". ثقة الشركة كلها واقفة على الـ key ده، فمكانه ورا hardware.

## Exercise
موقع بيستخدم signed tokens عمرها 24 ساعة. موظف اترفد الساعة 10:00، والحساب اتقفل في الـ database في ساعتها.

1. الموظف يقدر يفضل يستخدم الخدمة لحد إمتى؟
2. الفريق قصّر الـ access tokens لـ 5 دقايق، مع refresh token عمره 30 يوم بيتراجع على الـ database. جاوب تاني.
3. ده بيزود load قد إيه لـ 10,000 مستخدم نشط؟

## Solution
1. لحد ما الـ token ينتهي، يعني لحد **24 ساعة بعدها**. الـ signature لسه صحيحة وما حدش بيسأل الـ database.
2. الـ refresh الجاي هيفشل، يعني بالكتير **5 دقايق**.
3. كل مستخدم بيعمل refresh كل 300 ثانية: 10,000 / 300 يعني حوالي **33 مراجعة database في الثانية**، وده قليل جنب إنك تراجع كل request. عمر الـ token ببساطة مفتاح بتوازن بيه بين الـ load وسرعة رد الفعل.
