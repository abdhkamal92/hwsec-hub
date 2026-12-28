الفيديو ورّا إن البرنامج ممكن يقول سره من وقت تشغيله. هنا هنتعامل مع الوقت كقياس فيه noise، ونشوف المهاجم محتاج كام sample، والكود والـ hardware لازم يعملوا إيه.

## من exponential لـ linear
الـ comparison اللي بيقف عند أول byte غلط بيقسم مشكلة كبيرة لمشاكل صغيرة كتير. لكود من 8-byte، البحث الأعمى محتاج لحد 256^{8} = 1.8 × 10^{19} محاولة. لو الوقت بيكشف كام byte من الأول صح، المهاجم بيلاقي byte 1 في 256 محاولة بالكتير، بعدها byte 2، وهكذا: بالكتير 8 × 256 = 2,048 محاولة.

التقسيم ده لخطوات مستقلة هو النمط اللي ورا تقريبًا كل side channel في الـ module ده. القناة مش محتاجة تكشف كتير. محتاجة بس تأكد تخمين *جزئي*.

## كام sample
افترض إن byte زيادة صح بيضيف Δ = 5 ns، والقياس الواحد الـ standard deviation بتاعه σ = 1 µs. متوسط N مرات بيقلل الـ noise لـ σ/√N. عشان تفصل بين متوسطين بحوالي أربع standard deviations من الفرق بينهم:

```
Δ = 4 · σ · √(2/N)   →   N = 32 · (σ/Δ)² = 32 · 200² = 1.28 million
```

ده كتير على بني آدم، وقليل على script على نفس الـ network. الـ random delay بيرفع σ، فالـ N بيكبر مع σ^{2}، بس الفرق لسه موجود. الـ random delay تمن، مش علاج.

## الوقت من غير branch
الكود اللي ما فيهوش branch معتمد على secret لسه ممكن يسرّب، لأن الوقت كمان معتمد على *بيقرا منين* و*بيحسب إيه*.

| المصدر | مثال | بيكشف إيه |
| Branch | if (bit) multiply | الـ bit |
| Memory address | table lookup T[x ⊕ k] | الـ cache line، يعني الـ upper bits بتاعت x ⊕ k |
| Variable-time instruction | القسمة، وبعض الـ multipliers | حجم الـ operand |
| Prefetcher | data شكلها زي pointer | GoFetch, 2024 |
| Frequency scaling | clock معتمد على الـ power | Hertzbleed, 2022 |

الـ cache line اللي حجمها 64-byte بتشيل 16 table entries كل واحدة 4 bytes. يعني لما تشوف الـ line بتعرف الـ 4 bits العليا من 8-bit index. والـ 4 التانيين بييجوا من rounds بعدها، أو من طريقة alignment الـ tables.

## كتابة constant-time code
القاعدة: مفيش secret يقرر branch، ولا address، ولا operand لـ instruction وقتها متغير.

```
diff = 0
for i in 0..n-1:  diff |= a[i] ^ b[i]
return ((diff - 1) >> 8) & 1        // 1 only when diff == 0
```

كل الـ bytes بتتقري دايمًا. عشان تختار بين قيمتين، استخدم mask: `r = (x & m) | (y & ~m)`، و m يا كله وحايد يا كله أصفار.

وبعدها راجع الـ *binary*، مش الـ source. الـ compiler ممكن يحول الـ mask لـ branch، لأن النتيجة واحدة. أدوات زي dudect بتقارن توقيت صنفين من الـ inputs إحصائيًا. وأدوات مبنية على Valgrind بتعلّم على الـ key كأنه undefined memory، وبتبلّغ عن كل branch أو address معتمد عليه.

## الـ hardware عنده نفس المشكلة
bit-serial multiplier بيقف عند أعلى bit بواحد، و divider بينتهي بدري، و state machine بتفوّت digit بصفر: كل دول early exits في الـ silicon. الخاصية اللي تكتبها هي *data-oblivious latency*: عدد الـ cycles دالة في public parameters بس. وممكن تتثبت formally على نسختين من التصميم، زي ما درس 9.3 بيورّي. الـ RISC-V عنده Zkt extension، و Arm عنده DIT bit، عشان الـ software يعتمد على قايمة instructions توقيتها مش معتمد على الـ data.

> الـ constant time مش معناها نفس الوقت دايمًا. معناها إن الوقت والعناوين والـ branches ما بيعتمدوش على الـ *secret*.

## أخطاء منتشرة
- الـ comparison نفسه constant-time، بس الـ function بترجع بدري لما *الطول* يختلف، والطول كان سر.
- رسالة error بتاعت bad padding بتوصل أسرع من بتاعت bad MAC. الفرق ده كان كفاية لهجوم Lucky Thirteen على TLS سنة 2013.
- الكود كان صح، و processor feature جديدة كسرته. العقد بين الـ software والـ hardware لازم يتكتب.

## Exercise
قفل بيراجع كود من 6-digit رقم رقم، وبيقف عند أول غلط. كل رقم صح بيزود 2 µs. والقياس الواحد فيه σ = 10 µs.

1. محتاج كام تخمين بالكتير، لو التوقيت نضيف تمامًا؟
2. استخدم N = 32(σ/Δ)^{2} عشان تلاقي عدد التكرارات لكل مقارنة.
3. القفل بيسمح بخمس محاولات غلط وبعدها بيستنى دقيقة. الهجوم ياخد قد إيه؟

## Solution
1. عشر احتمالات لكل رقم، وست أرقام: بالكتير 60 تخمين، بدل 1,000,000.
2. الحسبة (10/2)^{2} = 25، يبقى N = 800 تكرار لكل تخمين.
3. الحسبة 60 × 800 = 48,000 محاولة. في مجموعات من خمسة، ده 9,600 دقيقة، يعني 6.7 يوم. التأخير بيساعد، بس مش بيشيل التسريب. الـ constant-time comparison هو اللي بيشيله، والقفل الدايم بعد عدد ثابت من المحاولات الفاشلة بيحط حد للي فاضل.
