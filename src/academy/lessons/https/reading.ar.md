الدرس ده مبني على درس 1.1: إنت عارف يعني إيه packet و port و DNS answer، وعارف إن أي جهاز في السكة ممكن يكون عدواني. هنا هتشوف برنامجين عمرهم ما اتقابلوا بيحموا كلامهم إزاي على طريق زي ده.

## نبدأ من الصفر
**إيه وليه.** الـ browser بتاعك و server محتاجين يتكلموا. **HTTP** هي اللغة اللي بيتكلموا بيها. اتكتبت كـ plain text، يعني أي حد بينقل الـ packets بتاعتك كان يقدر يقراها. **TLS** هي الحماية الملفوفة حواليها، و HTTP جوه TLS اسمه **HTTPS**.

**تشبيه.** الـ HTTP زي الكتابة على كروت بوستال مكشوفة. الـ TLS بيحطها في صندوق مقفول مفتاحه معاك إنت والطرف التاني بس، وقبلها بيراجع بطاقة الطرف التاني. *التشبيه بيقع فين:* الطرفين عمرهم ما اتقابلوا وما عندهمش مفتاح مشترك. لازم يعملوا واحد وناس تانية سامعة.

**بتشتغل إزاي، خطوة بخطوة.**
1. الـ browser بيسلّم ويعرض نص الـ key agreement.
2. الـ server بيرد بالنص بتاعه، ومعاه **certificate** (جملة موقّعة بتقول إن public key معين بتاع اسم معين).
3. الـ server **بيوقّع** على المحادثة، وده بيثبت إنه صاحب الـ key اللي في الـ certificate.
4. الطرفين بيحسبوا نفس الـ secret key.
5. من هنا ورايح كل حاجة بتتشفر بيه.

**الأدوات.** الـ **symmetric key** هو secret واحد بيقفل وبيفتح. الـ **public and private key** جوز: النص الـ public بيتوري لكل الناس، والنص الـ private عمره ما بيسيب صاحبه. الـ **digital signature** بتتعمل بالنص الـ private وبتتراجع بالنص الـ public.

**كلمات الدرس.**
| الكلمة | معناها |
| Request, response | السؤال اللي الـ browser بيبعته والإجابة اللي بتوصله |
| Method | الـ request عايز يعمل إيه: GET بيقرا، و POST بيبعت |
| Status code | رقم بيلخص الإجابة: 200 تمام، 404 مش موجود |
| Header | سطر معلومات زيادة مع الـ request أو الـ response |
| Cookie | قيمة صغيرة الموقع بيطلب من الـ browser يرجّعها بعدين |
| Certificate (X.509) | اسم + public key + تواريخ، وعليهم توقيع issuer |
| Certificate authority (CA) | جهة جهازك بيقبل توقيعها |
| Root store | قايمة الـ authorities اللي نظامك بيثق فيها |
| Diffie–Hellman (DH) | طريقة تتفقوا بيها على secret على خط ناس تانية بتقراه |
| AEAD | تشفير بيكتشف كمان أي تغيير |
| HSTS | الموقع بيقول للـ browser ما تكلمنيش غير بـ HTTPS |

## الـ HTTP: المحادثة نفسها
الويب شغال بـ **HTTP**، يعني request و response. الـ request بيقول method (GET للقراية، POST للإرسال)، و path، و headers زي `Host` و `Cookie`. الـ response شايل status code (200 نجاح، 301 اتنقل، 403 ممنوع، 404 مش موجود، 500 مشكلة في الـ server)، و headers، و body. والـ HTTP ما عندوش ذاكرة: كل request واقف لوحده، وعشان كده درس 0.5 احتاج sessions.

الـ HTTP العادي ما بيحميش أي حاجة. أي حد بيعدّي الـ packets بتاعتك يقدر يقرا الـ password ويغير الصفحة.

## الـ TLS: تلات وعود
الـ **TLS** قاعد بين الـ HTTP والـ TCP، وبيوعد بـ confidentiality و integrity و authentication للـ server.

1. **Key agreement.** كل طرف بيبعت قيمة Diffie–Hellman محسوبة من secret جديد. الاتنين بيوصلوا لنفس الـ key، واللي بيتنصت ما يقدرش.
2. **Authentication.** الـ DH لوحده ما بيقولش مين اللي رد. الـ server بيبعت الـ **certificate** بتاعه، ويوقّع الـ handshake بالـ private key المقابل.
3. **Records.** كل الـ data بعد كده متشفرة بـ AEAD cipher (درس 4.1)، فأي bit اتغير بيترفض.

ولأن الـ DH secrets بتترمي بعد كده، لو key الـ server اتسرق بعدين مش هيفتح الـ traffic المتسجل (**forward secrecy**).

## الـ Certificates و الـ chain of trust
الـ certificate (صيغة X.509) بيقول: الـ public key ده بتاع الأسماء دي، من تاريخ كذا لتاريخ كذا، وموقّع من الـ issuer ده. نظام التشغيل أو الـ browser بييجي ومعاه قايمة **root** authorities. الـ certificate بتاع الموقع غالبًا موقّع من **intermediate**، والـ intermediate موقّع من root. الـ browser بيراجع كل signature في السلسلة، والتواريخ، والاسم قصاد العنوان اللي إنت طلبته، والـ revocation لو متاح.

أغلب الـ certificates النهارده **domain validated**: اختبار أوتوماتيك إن اللي طلبها مسيطر على الاسم. وده بالظبط كل اللي علامة القفل معناها.

## الـ Attack surfaces
| نقطة الضعف | الهجوم | الدفاع | حدود الدفاع |
| أول زيارة على HTTP | يسيب الضحية على HTTP (stripping) | HSTS, preload list | أول زيارة من غير preload لسه مكشوفة |
| الـ authority | certificate طلع غلط | Certificate Transparency logs | بيكتشف بعد الإصدار، ولازم حد يتابع |
| المستخدم | domain شبه الأصلي وعليه certificate سليم | passkeys (درس 0.3)، قراية الاسم | الناس ما بتقراش العناوين |
| الجهاز | rogue root متثبت | ما تثبتش certificates مش عارفها، device management | malware بصلاحيات administrator يقدر يعملها |
| كود الـ client | مراجعة الـ certificate مقفولة "for testing" | tests بتتوقع فشل مع certificate وحش | بس لو الـ test موجود |
| الأطراف | malware عند أي طرف | endpoint security (module 2) | الـ TLS بيحمي السلك مش الأطراف |

## أنظمة حقيقية
الـ browser بتاعك، وتحديثات الـ apps، والـ cloud APIs، وأغلب الـ links بين الأجهزة والـ cloud بيستخدموا TLS. شبكات الشركات ساعات بتفتّش الـ traffic بإنها تثبت الـ root بتاعها على لابتوبات الشركة: نفس آلية الهجوم، بس بسلطة صاحب الجهاز. وعشان كده لازم تعرف جهازك بيثق في أنهي roots.

في الـ embedded devices، مراجعة الـ certificate محتاجة ساعة موثوقة، و root store، وطريقة تبدّل بيها الـ store ده بعد سنين. خطط للتلاتة، وإلا المنتج يا هيقف لما root ينتهي، يا هينزل السوق والمراجعة مقفولة.

## Exercise
1. افتح الـ certificate بتاع موقع بتستخدمه. اكتب الأسماء اللي بيغطيها، والـ issuer، وتاريخ الانتهاء.
2. ساعة جهاز بترجع لـ 1970 بعد انقطاع الكهربا. إيه اللي بيحصل لمراجعة الـ certificates، وهتعمل إيه؟
3. proxy الشركة بيوري الـ certificate بتاعه هو مكان بتاع البنك. أنهي وعد من وعود الـ TLS لسه قايم، وبين مين ومين؟
4. زميلك صلّح connection error بـ `verify=False`. ضحّى بإيه؟

## Solution
1. في أغلب الـ browsers، دوس على الأيقونة اللي جنب العنوان وافتح الـ certificate. الأسماء مكتوبة تحت **Subject Alternative Name**.
2. كل certificate هيبان إنه **not yet valid** وهيترفض. هات الوقت من مصدر تقدر تعمله authentication، أو حط ساعة ببطارية، وعمرك ما تحلها بإنك تتجاهل التواريخ.
3. الـ confidentiality والـ integrity قايمين **بينك وبين الـ proxy**، وبشكل منفصل بين الـ proxy والبنك. والـ proxy بيقرا كل حاجة.
4. الـ **authentication**، ومعاها الاتنين التانيين قصاد man in the middle: الـ traffic متشفر لأي حد يرد، مين ما يكون.
