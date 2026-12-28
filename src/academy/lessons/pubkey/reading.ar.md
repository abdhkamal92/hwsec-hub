الـ public-key cryptography بتحل مشكلة الـ symmetric cryptography ما تقدرش عليها: اتفاق بين أطراف مفيش بينهم أي حاجة مشتركة. هنا الأرقام اللي ورا الفيديو، متراجعة بالإيد، وأخطاء التنفيذ اللي حوّلت رياضة سليمة لمنتجات مكسورة.

## حجة العدد
لـ n جهاز، عدد الـ symmetric keys بين كل اتنين هو n(n − 1)/2. لـ 1,000 جهاز ده 499,500، وكل جهاز جديد بيزود ألف تانيين. مع الـ public keys كل جهاز ليه pair واحد، والثقة متركزة في root key واحد.

## الـ Diffie–Hellman بالأرقام
المعلن: p = 23 و g = 5. الـ Alice بتختار a = 6، و Bob بيختار b = 15.

```
A = 5^6  mod 23 = 15625 mod 23 = 8
B = 5^15 mod 23 = 19
Alice: 19^6  mod 23 = 2
Bob:    8^15 mod 23 = 2
```

الـ Eve لازم تحل 5^{x} ≡ 8 (mod 23). مع 22 مرشح ده تافه. الـ groups الحقيقية فيها primes على الأقل 2048-bit، أو elliptic curves حوالي 256 bits. الـ curve ممكن تبقى أصغر لأن أحسن هجوم معروف على curve كويسة هو generic وبيكلف حوالي 2^{n/2}، لكن الـ finite fields والـ factoring ليهم هجمات أسرع (sub-exponential).

| Security level | RSA أو finite-field DH | Elliptic curve |
| 112 bits | 2048 | 224 |
| 128 bits | 3072 | 256 |
| 192 bits | 7680 | 384 |

التلات أعمدة كلهم بيقعوا قدام quantum computer كبير، وده موضوع module 10.

## الـ RSA بالأرقام
عندنا p = 61 و q = 53 و n = 3233 و λ(n) = lcm(60, 52) = 780. اختار e = 17. يبقى d = 413، لأن 17 × 413 = 7021 = 9 × 780 + 1.

```
sign  m = 65:  s = 65^413 mod 3233 = 588
check:         588^17 mod 3233 = 65
```

الـ textbook RSA مش signature scheme. هو multiplicative: توقيع m_{1}·m_{2} هو حاصل ضرب التوقيعين. الـ padding زي PSS بيدمر التركيبة دي، وهو جزء من الأمان مش ديكور.

## أخطاء كسرت منتجات حقيقية
- **Unauthenticated exchange.** الـ Diffie–Hellman من غير identity بيديك قناة آمنة مع طرف مجهول.
- **Points not checked.** في الـ elliptic-curve DH، النقطة اللي بتوصلك لازم تكون على الـ curve وفي الـ subgroup الصح. غير كده المهاجم بيبعت نقط الـ order بتاعها صغير ويعرف الـ private key حتة حتة. الـ Curve25519 مع X25519 متصمم عشان الغلطة دي تبقى صعبة.
- **Repeated nonce in ECDSA.** توقيعين بنفس الـ k بيدوا الـ private key بسطرين جبر (درس 16.2). الـ RFC 6979 بيشتق k من الـ key والرسالة. وعشان مقاومة الـ faults، زوّد randomness جديدة في الاشتقاق ده كمان، لأن الـ signature الـ deterministic بالكامل بتخلي المهاجم يقارن run غلط بـ run صح.
- **Verification that accepts too much.** في 2022، مراجعة الـ ECDSA في Java كانت بتقبل r = s = 0 لأي رسالة. range check واحد ناقص، وكل signature بقت سليمة.

## الـ Certificates والسلاسل
الـ certificate بيقول: *الـ issuer X بيقر إن الاسم N بيملك الـ public key P، للأغراض U، لحد تاريخ T*. مراجعة السلسلة يعني تراجع كل signature لحد trusted root، **و** كمان التواريخ، والأسماء، والاستخدامات المسموحة، والـ flag اللي بيقول "الـ key ده مسموح له يوقّع certificates تانية"، والـ revocation. الثغرة الكلاسيكية إنك تراجع كل التوقيعات وتنسى آخر flag ده، فأي عميل عند الـ CA يقدر يطلّع certificates.

للأجهزة، السلسلة غالبًا بتبقى: manufacturer root (offline وجوه HSM)، بعده product-line CA، بعده device certificate. الجهاز بيولّد الـ key pair بتاعه جوه الـ chip ويطلّع الجزء الـ public بس. والمصنع بيوقّع جملة وعمره ما بيشوف الـ secret.

## ليه hybrid
عملية P-256 واحدة على microcontroller صغير بتاخد من milliseconds لمئات الـ milliseconds. والـ AES على نفس الـ chip بيخلص block في microseconds. فالـ public-key operations بتتعمل مرة في الـ session، والـ symmetric keys المشتقة منها هي اللي بتشتغل. استخدم *ephemeral* keys في التبادل: لما بتتمسح بعد الـ session، الـ long-term key لو اتسرق بعدين مش هيفتح أي traffic متسجل. ده اسمه forward secrecy.

> تلات شغلانات منفصلة: الـ DH بيعمل *secret*، والـ signature بتديله *صاحب*، والـ certificate بيدي الصاحب *اسم*. أي protocol ناقصه واحد منهم فيه خرم بنفس الشكل بالظبط.

## مصمم الـ hardware بيتحكم في إيه
الـ scalar multiplication ما ينفعش تعتمد على الـ scalar لا في الوقت، ولا في عناوين الـ memory، ولا في ترتيب العمليات. الـ Montgomery ladder بيعمل addition واحدة و doubling واحدة لكل bit. ونقطة ضعفه هي الـ conditional swap، اللي فيها secret bit واحد بيشغّل 256 multiplexer في نفس اللحظة، ودي إشارة قوية. الـ randomised projective coordinates والـ scalar blinding (استخدم k + r·n بدل k، مع r عشوائي) بيخلوا الـ runs المتكررة شكلها مختلف.

## Exercise
استخدم الـ RSA key: n = 3233 و e = 17 و d = 413.

1. مهاجم معاه توقيع 2 وتوقيع 3 تحت textbook RSA. ورّي إزاي ياخد توقيع على 6 من غير الـ private key.
2. ليه إنك تعمل hash للرسالة الأول بيوقف النسخة البسيطة دي؟

## Solution
1. عندنا s_{2} = 2^{413} mod n و s_{3} = 3^{413} mod n. حاصل ضربهم modulo n هو (2 · 3)^{413} = 6^{413} mod n، وده بالظبط التوقيع على 6. اتأكد بإنك ترفع حاصل الضرب لأس 17: النتيجة 6.
2. المهاجم دلوقتي محتاج رسايل الـ *hashes* بتاعتها بتحقق h(m) = h(m_{1}) · h(m_{2}) mod n، والـ hashes ما حدش يقدر يوجهها. والـ padding schemes الكاملة بتزود كمان: بتملا عرض n كله، لأن الـ 256-bit hash لوحده رقم صغير ممكن يتحلل لـ primes صغيرة، وفيه هجمات ذكية بتجمع توقيعات كفاية على الـ primes دي.
