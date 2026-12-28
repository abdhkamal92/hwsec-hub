الـ key لازم يبقى مظبوط بالحرف، والـ PUF مش كده. الـ fuzzy extractor بيقفل المسافة دي. هنا هنعمل الحسابات، لأن الأخطاء اللي بتصلحها والـ entropy اللي بتخسرها طرفين في معادلة واحدة.

## الـ Code offset
```
Enrol:      choose random key message s, codeword c = Encode(s)
            helper data  h = w xor c          (public)
Reproduce:  read w' = w xor e
            c' = w' xor h = c xor e
            s  = Decode(c')                   (right if e is small enough)
            key = Hash(s or w)
```

الـ PUF بيشتغل كـ one-time pad على الـ codeword. والـ decoder بيشيل أخطاء الـ pad.

## الـ helper data بتكشف إيه
الـ code من نوع [n, k] فيه 2^{k} codewords. اللي يعرف h يعرف إن w واحد من 2^{k} مرشح بدل 2^{n}. يعني لحد n − k bits بيضيعوا:

```
remaining  ≥  H_min(w) − (n − k)
```

لو w فيه full entropy، بيفضل k bits زي المتوقع. ولو w فيه bias، الخسارة بتوجع. مع min-entropy rate يساوي 0.77 و repetition code من نوع [5, 1]: الحسبة 5 × 0.77 = 3.85، ناقص 4، بتدي أقل من صفر. الـ bound مش بيضمن أي حاجة. ده اسمه *repetition code pitfall*، ولقوه في تصميمات منشورة. العلاج debiasing step قبل الـ code، أو codes الـ rate بتاعها أعلى.

## تصميم محسوب
خد code شبه BCH طوله 64 وفيه 7 data bits. بيصلح على الأقل t = 13 خطأ. محتاج كام block لـ key من 128 bits، من PUF عشوائي تمامًا؟ الحسبة 128/7 = 18.3، يعني 19 block، و 19 × 64 = 1,216 PUF bits.

دلوقتي نسبة الفشل. مع bit error rate يساوي 6 %، عدد الأخطاء في 64 bits الـ mean بتاعه 3.8. وأكتر من 13 بيحصل باحتمال حوالي 2 × 10^{−5}. مع 19 block، الـ key بيفشل في حوالي 4 × 10^{−4} من كل مرات التشغيل. يعني جهاز من كل 2,500 بيرفض في أي power-up، وده كتير جدًا على منتج.

| الخطوة | التأثير |
| كرر 3 مرات وصوّت الأول | من 6 % لـ 1.04 % بتلات أضعاف الـ bits |
| وبعدها نفس الـ code | الفشل أقل بكتير من 10^{−9} |
| التكلفة | 3,648 PUF bits، حوالي 0.5 KB من الـ SRAM |

عشان كده التصميمات العملية بتركّب inner code بسيط مع outer code أقوى.

## الـ helper data مدخل من العدو
هي قاعدة في flash عادية. المهاجم يقدر يغيرها ويتفرج الجهاز لسه شغال ولا لأ. اقلب bits في block واحد لحد ما الـ decoder يوصل لحده. ساعتها قلبة زيادة هتفشل أو لأ حسب PUF bit. تكرار ده طلّع keys كاملة في هجمات منشورة. يبقى الـ helper data لازم يبقى عليها authentication، مثلًا بإنك تدخّل hash بتاعها في الـ key derivation، والجهاز ما ينفعش يسمح بفشل من غير حد.

## والـ decoder بيسرّب
الـ error correction بيشتغل على الـ secret نفسه، والـ decoders البسيطة الـ power والـ timing بتوعها معتمدين على الأخطاء. يعني key عمره ما كان موجود في memory ممكن برضه يتقري من decoder من غير حماية side-channel.

> الأخطاء اللي اتصلحت، والـ entropy اللي ضاعت، والـ area اللي اتستخدمت: اختار اتنين. وعمرك ما تثق في الـ helper data.

## Exercise
PUF فيه bit error rate يساوي 10 % ومن غير bias.

1. بتستخدم majority voting على 5 cells. إيه نسبة الخطأ الفاضلة؟ تلاتة أو أربعة أو خمسة أخطاء بيفشّلوه.
2. كل key bit محتاج كام bit من الـ helper data مع الـ code ده؟
3. لـ key طوله 128 bits بالـ code ده بس، إيه احتمال إن الـ key يطلع غلط؟

## Solution
1. الحسبة 10 × 0.1^{3} × 0.9^{2} + 5 × 0.1^{4} × 0.9 + 0.1^{5} = 0.0081 + 0.00045 + 0.00001 = 0.86 %.
2. أربعة، لأن n − k = 4.
3. الحسبة 1 − (1 − 0.0086)^{128} = 1 − e^{−1.10} = 67 %. لوحده مالوش فايدة. محتاج code تاني، أو تكرار أطول.
