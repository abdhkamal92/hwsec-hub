الدرس ده مبني على درس 1.1 (الـ networks) ودرس 1.2 (الـ HTTP والـ TLS). بيشرح إيه اللي بيشتغل فين لما تفتح صفحة، وبعدها أهم أربع عائلات من الثغرات.

## نبدأ من الصفر
**إيه وليه.** الـ **website** برنامج على كمبيوتر حد تاني، والـ browser بتاعك بيكلمه. موجود عشان أي حد يستخدم خدمة من غير ما يثبتها.

**التلات ملفات اللي الصفحة معمولة منهم.** **HTML** بيقول إيه اللي في الصفحة. **CSS** بيقول شكله إيه. و **JavaScript** برنامج بيشتغل جوه الـ browser بتاعك، ويقدر يغير الصفحة أو يبعت requests.

**تشبيه.** الـ server مطبخ مطعم، والـ browser ترابيزتك، والـ database المخزن. *التشبيه بيقع فين:* جزء من تعليمات "المطبخ" (الـ JavaScript) بيشتغل على ترابيزتك إنت، وتقدر تقراه وتغيره.

**بتشتغل إزاي، خطوة بخطوة.**
1. الـ browser بيطلب صفحة.
2. برنامج الـ server بيقرا اللي محتاجه من **database**، ودي بتحفظ الـ data في tables وبتجاوب أسئلة مكتوبة بلغة **SQL**.
3. بيبعت HTML و CSS و JavaScript.
4. إنت بتعمل login. الـ server بيدي الـ browser **cookie**، زي تذكرة الأمانات.
5. الـ browser بيرفق الـ cookie دي مع كل request بعد كده لوحده، فالـ server بيعرف إنه لسه إنت.

**كلمات الدرس.**
| الكلمة | معناها |
| Origin | scheme + host + port، زي `https://shop.example:443` |
| Same-origin policy | قاعدة في الـ browser بتبعد كود موقع عن data موقع تاني |
| CORS | إذن من الـ server لـ origin تاني إنه يقرا إجاباته |
| Cookie, session | التذكرة اللي الـ browser بيبعتها، وذاكرة الـ server اللي وراها |
| Database, SQL | مخزن الـ data، ولغة الأسئلة اللي بتتوجه له |
| Encode | تكتب الحروف الخاصة بشكل يخليها تتعرض، مش تتنفذ |
| XSS | اختصار Cross-Site Scripting: script بتاع حد بيشتغل كأنه الموقع |
| CSRF | اختصار Cross-Site Request Forgery: موقع تاني بيخلي الـ browser بتاعك يتصرف |
| Injection | data مكتوبة بقت جزء من command |
| CSP | اختصار Content Security Policy: الموقع بيكتب قايمة الـ scripts المسموح لها تشتغل |

## إيه بيشتغل فين
الصفحة هي **HTML** (المحتوى)، و **CSS** (الشكل)، و **JavaScript** (برنامج). الـ browser بينزّل التلاتة من الـ server ويشغّل البرنامج على جهازك. وعلى الناحية التانية فيه برنامج server بيستقبل requests ويسأل database ويبني responses. الـ HTTP ما بيفتكرش حاجة، فالـ server بيدي الـ browser **cookie**، والـ browser بيرجّعها أوتوماتيك.

## الحيطة بين المواقع
بما إن كود كل المواقع بيشتغل جوه الـ browser بتاعك، الـ browser بيفصل بينهم. الـ **origin** هو scheme و host و port: `https://bank.example:443`. الـ **same-origin policy** بتمنع script من origin إنه يقرا data بتاعت origin تاني. الصفحة لسه تقدر *تبعت* أنواع كتير من الـ requests لـ origin تاني؛ اللي ما تقدرش تعمله إنها تقرا الإجابة، إلا لو الـ server ده سمح (CORS).

## أربع عائلات من الثغرات
| الثغرة | بيحصل إيه | أصل المشكلة | الحل الأساسي | طبقة زيادة |
| Cross-site scripting | script المهاجم بيشتغل كأنه الموقع | نص المستخدم اتعامل كأنه كود | encode وإنت بتطلّع الـ output | Content Security Policy, HttpOnly |
| Request forgery (CSRF) | الـ browser بتاعك بينفذ action لموقع تاني | الـ cookies بتتبعت أوتوماتيك | SameSite cookies, anti-forgery token | تأكيد الأفعال الخطيرة |
| Injection (SQL, shell) | الـ data بقت جزء من command | strings متلزقة في commands | prepared statements، من غير shell | حسابات بأقل صلاحيات |
| Broken access control | مستخدم بيعمل حاجة مش من حقه | الـ server ما بيراجعش | راجع في كل request | deny by default, tests |

الـ cross-site scripting بييجي **stored** (الموقع بيحفظه ويعرضه للكل)، أو **reflected** (جاي في لينك)، أو **DOM-based** (الـ script بتاع الصفحة نفسها هو اللي عمله). دودة Samy سنة 2005 كانت stored: كل profile مصاب كان بينقل الكود للزائر اللي بعده.

الـ broken access control أول بند في OWASP Top 10 في نسختين 2021 و 2025.

## القاعدة الواحدة
الـ browser تحت سيطرة المستخدم بتاعه، والمستخدم ده ممكن يكون هو المهاجم. إنك تخبي زرار، أو تراجع field بـ JavaScript، أو تعطّل control، كل ده **usability** مش security. أي قرار مهم لازم يتاخد تاني على الـ server.

## الـ Embedded devices
الـ routers والكاميرات وأجهزة المعمل بتفتح web interfaces، غالبًا مكتوبة بسرعة ونادرًا ما بتتحدّث، وشغالة بكل الصلاحيات. صفحة بتعمل ping لعنوان إنت بتكتبه هي المثال الكلاسيكي للـ shell injection؛ و settings form من غير anti-forgery token أي موقع بتزوره وإنت عامل login يقدر يبعته. ابعد صفحاتهم عن الـ internet، واعمل logout، وحدّثهم.

## Exercise
استخدم بس training application على جهازك إنت (مثلًا OWASP Juice Shop).

1. صفحة بحث بتعرض "No results for X"، و X هي اللي إنت كتبته. تختبر إيه، والـ server المفروض يعمل إيه؟
2. بنك بيغير الإيميل بـ `GET /change?mail=...`. قول مشكلتين.
3. developer شال زرار Delete للمستخدمين العاديين. تبعت أنهي request عشان تتأكد إن الحل حقيقي؟
4. ليه HttpOnly ما بتوقفش كل ضرر الـ XSS؟

## Solution
1. اكتب markup مالوش ضرر وشوف هل **بيتنفذ** بدل ما يتعرض. الـ server لازم يعمل **encode** للنص بصيغة HTML وهو بيكتبه جوه الصفحة.
2. أي موقع تاني يقدر يشغّله بلينك أو صورة (**request forgery**)، والعنوان بيتسجل في **الـ logs والـ history**. استخدم POST مع anti-forgery token، واطلب الـ password تاني.
3. ادخل كمستخدم عادي وابعت **الـ delete request بإيدك**. لازم الـ server هو اللي يرفضه.
4. الـ script ما يقدرش يقرا الـ cookie، بس هو **شغال جوه الـ session بتاعتك**: يقدر يدوس، ويبعت requests، ويقرا الصفحة.
