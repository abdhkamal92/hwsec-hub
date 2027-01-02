سؤالين بيقرروا الـ cryptographic system عايش ولا ميت: هل حد كان يقدر يتوقع الرقم ده، وهل ده حصل دلوقتي؟ هنا هتاخد المقياس بتاع الأول وقواعد التصميم بتاعت التاني.

## قياس المفاجأة
الـ Shannon entropy متوسط. والمهاجم مش مهتم بالمتوسطات. بيجرب القيمة الأكثر احتمالًا الأول. عشان كده الـ security بتستخدم *min-entropy*: `H_min = −log2(p_max)`، و p_max هو احتمال أكتر نتيجة متوقعة.

خد 8-bit value بتبقى 0 نص الوقت، ومتوزعة بالتساوي على الـ 255 قيمة التانيين في النص التاني. الـ Shannon entropy حوالي 5 bits. والـ min-entropy بالظبط 1 bit: اللي يخمّن 0 دايمًا بيبقى صح مرة من كل مرتين.

| المصدر | شكله | Min-entropy |
| وقت الـ boot بالثواني، واليوم معروف | 32 bits | 16.4 bits |
| 16-bit seed متكبّر لـ 256-bit key | 256 bits | 16 bits |
| LFSR من 64 bits، والـ state مجهولة | stream مالوش آخر | 64 bits في المجموع |
| عملة عادلة، 128 رمية | 128 bits | 128 bits |

أي معالجة deterministic عمرها ما بتزود entropy. الـ hash بتاع 16-bit seed شكله مثالي، وليه 65,536 قيمة ممكنة.

## ليه الاختبارات ما تقدرش تدي شهادة
الـ statistical test suites بتقارن stream باللي كان هيطلع من مصدر *uniform*. الـ AES في counter mode بـ key كله أصفار بينجح في كل اختبار، وأي حد يقدر يتوقعه. الاختبارات تقدر تكتشف مصدر مكسور. لكن ادعاء "unpredictable" محتاج *physical model*: أنهي noise، وقد إيه لكل sample، وليه المهاجم ما يقدرش يتحكم فيه. الـ SP 800-90B بيخلي ده رسمي. المصمم لازم يبرر تقدير الـ entropy، والاختبارات تقدر تنزّله بس.

## سلسلة الـ generator
1. **Noise source.** jitter بتاع ring oscillators، أو metastability، أو avalanche noise.
2. **Health tests** على الـ raw samples. الـ SP 800-90B بيطلب اتنين بسيطين شغالين طول الوقت. الـ *repetition count test* بيطلّع إنذار لو نفس القيمة اتكررت كتير. والـ *adaptive proportion test* بيطلّع إنذار لو قيمة واحدة سيطرت على window. لمصدر فيه H bits لكل sample ونسبة false alarm تساوي 2^{−20}، حد التكرار هو 1 + ⌈20/H⌉: مع H = 0.5 يبقى 41 sample متساويين ورا بعض.
3. **Conditioning.** hash أو block-cipher construction بيحول samples ضعيفة كتير لـ full-entropy seed. عشان تاخد 256 bits من مصدر فيه 0.5 bits لكل sample، محتاج على الأقل 512 sample، والـ standard بيطلب فوقها margin قدره 64 bits.
4. **DRBG.** مبني على Hash أو HMAC أو CTR، وبيتعمل له reseed كل فترة.

الإنذار لازم *يتستخدم*. الـ output لازم يقف. التصميم اللي بيرفع status bit ما حدش من الـ software بيقراه ما عندوش health test.

## أول ثواني في العمر
دراسات 2012 بتاعت Heninger وزمايلها، و Lenstra وزمايله، لقت أجهزة كتير بتشترك في RSA factors. والآلية بتعلّم. الـ key اتولّد في أول boot، قبل ما الـ operating system يكون جمع أي randomness. جهازين بدأوا بنفس الـ state، وطلّعوا *نفس الـ prime الأول*، وبعدها افترقوا لأن clock tick اتغير بين الـ prime الأول والتاني. نفس الـ p و q مختلف: `gcd(n1, n2) = p`.

تلات حلول: hardware source جاهز قبل أي key generation، و generator *بيستنى* لحد ما يتعمل له seed، و secret مختلف لكل جهاز بيتحقن في الإنتاج ويتخلط في الـ seed، عشان حتى لو الـ noise source ميت ما تطلعش أجهزة متطابقة.

## الـ Freshness: اختار حسب القيود
| | Challenge | Counter | Timestamp |
| رسايل زيادة | رايح جاي مرة | مفيش | مفيش |
| المطلوب عند الـ prover | ولا حاجة | تخزين بيعيش بعد قطع الكهربا | ساعة موثوقة |
| المطلوب عند الـ verifier | randomness كويسة | آخر قيمة لكل جهاز | ساعة و tolerance |
| Replay window | مفيش | مفيش | الـ tolerance |
| الفشل المعتاد | nonce متوقع أو متكرر | الـ counter بيرجع لورا بعد reset | المهاجم غيّر الساعة |

**الـ Counters في الواقع.** الـ flash بتتآكل، فاحجز بالـ blocks. وقت الـ boot اكتب `limit = stored + 1000`، وبعدها استخدم الأرقام اللي تحت الـ limit من الـ RAM. بعد قطع الكهربا بتفوّت لحد 1,000 رقم وعمرك ما بتكرر واحد. مع 32-bit counter ورسالة كل ثانية، حتى مع reset كل ساعة الـ counter بيكفي حوالي 100 سنة.

**الـ Nonces في الواقع.** استخدم 128 random bits. خزّن كل nonce طلّعته مع وقت انتهائه، وامسحه في أول استخدام *مهما كانت النتيجة*، وعمرك ما تسيب الجهاز يختار ناحيتي الـ freshness الاتنين.

## الـ encoding من غير لبس
الـ MAC بيحمي bytes، مش معاني. لو `id = "a", data = "bc"` و `id = "ab", data = "c"` بيطلعوا نفس الـ bytes، يبقى tag واحد بينفع للاتنين. استخدم fixed-width fields أو length prefixes، وحط protocol label و version في الأول، عشان رسالة من protocol ما يتعملهاش replay في protocol تاني.

> الـ randomness ادعاء عن معرفة المهاجم. والـ freshness ادعاء عن الوقت. مفيش cipher بيدي ولا واحد فيهم، فالتصميم هو اللي لازم يديهم.

## Exercise
sensor بيشتق الـ session nonce بتاعه كـ `SHA-256(serial number | boot counter)`. الـ boot counter متخزن في الـ flash وبيزيد مع كل تشغيل. وجوه الـ session الواحدة، الـ nonce بيزيد واحد مع كل رسالة.

1. هل الـ nonce ما يتوقعش؟ وهل الـ AES-GCM محتاجه كده؟
2. الجهاز شغال ببطارية الجهد بتاعها وقع وقت flash write، والقيمة القديمة للـ counter هي اللي فضلت. إيه اللي يحصل؟
3. اقترح ترتيب آمن للعمليات.

## Solution
1. هو **ممكن يتوقع** لأي حد يعرف الـ serial number. الـ GCM محتاج الـ nonces تبقى *ما بتتكررش* (unique)، مش سرية ولا غير متوقعة، فدي لوحدها تمام. لو نفس القيمة اتستخدمت كـ *challenge* لطرف تاني، التوقع هيبقى خرم حقيقي.
2. اتنين sessions بيبدأوا بنفس الـ nonce تحت نفس الـ key. الـ key streams بتتكرر، والـ authentication key بتاع الـ GCM ممكن يطلع. والمهاجم اللي متحكم في الـ supply هيعمل ده عن قصد.
3. اكتب قيمة الـ counter الجديدة، واقراها تاني واتأكد منها، وبعدها بس اشتق الـ nonce وابعت أول رسالة. استخدم مكانين تخزين كل واحد معاه checksum، ودايمًا اكتب فوق الأقدم، عشان كتابة مقطوعة ما تدمرش آخر قيمة سليمة. ولو ولا مكان فيهم طلع سليم، اقف بدل ما تبدأ من الصفر.
