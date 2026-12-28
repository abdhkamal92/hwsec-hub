الـ hash هو اللي شايل الشغل في السكوت ورا الـ signatures والـ boot والـ key derivation والـ ledgers. هنا هنحوّل التلات وعود لأرقام، ونشوف ليه طريقة البناء مهمة، وننزل بـ SHA-256 لحد الـ critical path.

## التلات وعود، بكمية الشغل
لـ n-bit hash من غير ضعف في تركيبه:

| الهدف | المهاجم يكسب لو | الشغل |
| Preimage | لقى أي input لـ digest معين | 2^{n} |
| Second preimage | لقى input تاني لـ input *معين* | 2^{n} |
| Collision | لقى أي input-ين ليهم نفس الـ digest | 2^{n/2} |

تقدير الـ birthday: بعد q من الـ random digests، احتمال الـ collision حوالي q^{2}/2^{n+1}. مع n = 256 و q = 2^{128} بيوصل لرقم ثابت. ومع digest متقصر لـ 64-bit، بيكفي 2^{32} محاولة، يعني دقايق على لابتوب.

إنت محتاج أنهي وعد؟ الـ firmware image اللي *إنت* كتبتها محتاجة second-preimage resistance بس. أول ما حد تاني يقدر يأثر في المحتوى، زي مورّد بيديك file توقّعه، الـ collision resistance بتبقى مهمة، لأنه يقدر يجهّز نسختين مقدمًا. الـ SHA-1 collision سنة 2017 (SHAttered) طلّع ملفين PDF مختلفين بـ digest واحد.

## ليه الـ prefix MAC بيقع
الـ SHA-256 بيستخدم Merkle–Damgård construction. الرسالة بيتعمل لها padding، وبتتقطّع لـ 512-bit blocks، وكل block بيحدّث state حجمها 256-bit. والـ digest *هو* آخر state. يعني من `SHA-256(key | message)` والطول، أي حد يقدر يحمّل الـ state ويكمل بـ blocks زيادة. ده اسمه length extension.

الـ HMAC بيقفل الباب:

```
HMAC(K, m) = H( (K ⊕ opad) | H( (K ⊕ ipad) | m ) )
```

الـ hash الخارجي بيخبي الـ state الداخلية. الـ SHA-3 ما عندوش المشكلة دي. هو sponge، والـ digest بيكشف جزء بس من الـ state اللي حجمها 1600-bit، فالـ key ممكن يتحط في الأول وخلاص (الـ KMAC بيعمل ده صح). والـ SHA-512/256 والـ SHA-384 كمان بيقاوموا الـ extension لأنهم متقصرين.

## من secret واحد لـ keys كتير
عمرك ما تستخدم key واحد لشغلانتين. الـ HKDF بيعمل التقسيم في خطوتين. الـ *Extract* بياخد secret مش متوزع بانتظام، زي نتيجة Diffie–Hellman أو output الـ fuzzy extractor، ويطلّع key منتظم: `PRK = HMAC(salt, secret)`. والـ *Expand* بيعمل بعدها keys مستقلة على قد ما تحتاج: `HMAC(PRK, label | counter)`. الـ label هو الجزء المهم: "encryption, device to server" و "authentication, server to device" لازم يبقوا strings مختلفة.

الـ extraction ما بتخلقش entropy. لو رد الـ PUF فيه 60 bits من الـ min-entropy، الـ 256-bit key برضه فيه 60 bits.

## الـ SHA-256 كـ circuit
تمن 32-bit registers، من a لـ h. وفي كل round من الـ 64:

```
T1 = h + Σ1(e) + Ch(e,f,g) + K[t] + W[t]
T2 = Σ0(a) + Maj(a,b,c)
h=g; g=f; f=e; e=d+T1; d=c; c=b; b=a; a=T1+T2
```

الـ critical path هو الـ `a` الجديدة: سبع operands في نتيجة واحدة. والأدوات اللي مصمم الـ arithmetic بيمد إيده عليها بتنفع هنا على طول.

- الـ **Carry-save adders** بيضغطوا 3 operands لـ 2 من غير carry chain. سبع operands محتاجين أربع مستويات من الـ 3:2 compressors (7 → 5 → 4 → 3 → 2) و carry-propagate adder واحد في الآخر.
- الـ **Pre-computation**: الجمع K[t] + W[t] ممكن يتعمل قبلها بـ cycle، لأن الاتنين معروفين.
- الـ **Unrolling** لـ round-ين في الـ cycle بيساعد الـ throughput لكل block وغالبًا بيقلل الـ clock.

الـ block الواحد بياخد 64 cycles زائد واحدة أو اتنين. والـ HMAC لرسالة قصيرة محتاج أربع compressions، حوالي 260 cycles. الاتنين اللي بيمتصوا الـ key pads معتمدين على الـ key بس، فالـ states بتاعتهم ممكن تتخزن ويتعاد استخدامها، وده بيقلل الشغل للنص. ولو خزنتهم، احميهم زي الـ key نفسه.

## التسريب
أول block في الـ HMAC بيخلط secret key مع constant، فالـ key ما بيقابلش data بتتغير هناك. في الـ block التاني، الـ *state* السرية بتقابل الرسالة المعروفة، والـ DPA بيشتغل على ده. الجمع modulo 2^{32} هو اللي بيخلي masking الـ SHA-2 غالي: الـ Boolean masks بتناسب XOR و AND، والـ arithmetic masks بتناسب الجمع، والـ SHA-2 بيبدّل بين الاتنين. الـ SHA-3 بيستخدم بس XOR و AND و NOT و rotation، فالـ masking بتاعه أرخص بكتير. لو محتاج masked hash، دي حجة قوية لصالح الـ sponge.

> السرعة بيقررها الجمع. والأمان بيقرره الـ comparison، وفصل الـ keys، ومين يقدر يتفرج على الـ block التاني.

## الأشجار
اعمل hash للـ leaves، وبعدها hash للأزواج لحد root واحد. عشان تثبت إن leaf تابعة لشجرة فيها n leaves بتبعت log_{2} n من الـ digests: 20 hashes، يعني 640 bytes، لمليون leaf. حط prefixes مختلفة على الـ leaves والـ inner nodes، وإلا inner node ممكن تتقدم على إنها leaf.

## Exercise
بتعمل tag check في الـ hardware. الـ tag اللي وصل، طوله 256-bit، بيتقارن باللي اتحسب، 32 bits في كل cycle، والـ block بيرفع `fail` أول ما word تختلف.

1. المهاجم يقدر يقيس الـ cycles بالظبط ويبعت tags على قد ما هو عايز. تزوير tag واحد ياخد كام محاولة بالكتير؟
2. اوصف comparator يصلحها، و fault attack واحد ضد الـ comparator بتاعك.

## Solution
1. أول word ممكن تتعرف في 2^{32} محاولة بالكتير، بعدها التانية، وهكذا لتمن words: 8 × 2^{32} = 2^{35} محاولة، بدل 2^{256}. على 100,000 محاولة في الثانية ده حوالي أربع أيام.
2. اعمل XOR للـ tag-ين word بـ word، واعمل OR للفروق في accumulator على التمن cycles كلهم. وقرر في الآخر بس، فالوقت عمره ما بيتغير. الـ fault attack: glitch على الـ reset بتاع الـ accumulator أو على آخر load فيه عشان يفضل صفر، والصفر معناه "equal". ابدأ الـ accumulator من constant مش صفر ولازم يتوصل له بالظبط، واعمل encode للنتيجة في كذا bit، وعِد إن التمن words كلهم اتعالجوا فعلًا.
