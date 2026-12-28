الـ simulation بتسأل: هل مثال معين شغال؟ والـ formal verification بتسأل: هل فيه counterexample موجود؟ هنا هنشوف إزاي property بتبقى proof، وأنهي properties مناسبة للـ security.

## حجم المشكلة
أربعين input bit على مليون test في الثانية بياخدوا 2^{40}/10^{6} = 1.1 × 10^{6} ثانية، يعني 12.7 يوم، لـ clock cycle واحدة بس. ومع state بيبقى مستحيل. الـ solver مش بيعد كل الحالات. بيتعلم من كل تناقض، ويستبعد مناطق كاملة مرة واحدة.

## من property لـ proof
```
assert property ( @(posedge clk)  locked  |->  dbg_out == 0 );
assert property ( @(posedge clk)  locked && !rst  |=>  locked );
```

الـ **Bounded model checking** بيفرد الـ circuit لـ k cycles ويسأل الـ solver عن مخالفة. بيلاقي bugs بسرعة، وبيدي waveform قصيرة. وعدم وجود مخالفة لحد k = 50 ما بيقولش حاجة عن cycle رقم 51.

الـ **Induction** بيغطي كل الوقت. الـ *Base*: الـ property صحيحة بعد الـ reset. والـ *Step*: لو صحيحة دلوقتي، تبقى صحيحة في الـ cycle الجاية، من *أي* state هي صحيحة فيها.

الـ step كتير بيفشل مع إن التصميم صح، لأن الـ solver بيبدأ من state عمرها ما ممكن نوصلها. العلاج *invariant* زيادة بيستبعدها، زي "الـ state register دايمًا فيه واحد من الخمس codes القانونية". إنك تلاقي invariants كويسة هو الشغل الحقيقي.

## الـ security محتاجة أكتر من run واحدة
"الـ key ما بيأثرش على الـ output" مش جملة عن run واحدة. دي بتقارن اتنين. ابني نسختين من الـ circuit، بـ public inputs متساوية و keys مختلفة، واثبت إن كل الـ public outputs متساوية في كل cycle:

```
  copy 1 ( key1, pub ) ->  out1, done1
  copy 2 ( key2, pub ) ->  out2, done2
  assert  done1 == done2          constant time
  assert  out1  == out2           no flow of information
```

ده اسمه *self-composition*، أو miter. لـ cipher، الـ assertion التانية قوية زيادة، لأن الـ ciphertext لازم يعتمد على الـ key. اكتب الـ output المسموح بيه صراحة، وراجع الباقي.

الـ **Taint tracking** تقريب أرخص: كل bit بياخد علامة "معتمد على الـ secret"، والـ gates بتنقل العلامات. القاعدة الدقيقة لـ AND gate إن الـ gate المقفولة بتوقف العلامة. لو الـ input التاني 0 نضيف، الـ output نضيف. القواعد البسيطة من غير الاستثناء ده بتطلّع false alarms.

## الـ proof بيغطي إيه
| السؤال | متغطي؟ |
| كل الـ inputs وكل الـ sequences | آه |
| properties إنت ما كتبتهاش | لأ |
| افتراضات غلط عن البيئة | لأ |
| Glitches, probes, side channels | بس لو معمولها model |
| تغييرات بعد الـ synthesis | بس مع equivalence check |

فيه غلطتين بيحولوا النتيجة الخضرا لولا حاجة. افتراض بيناقض نفسه بيخلي كل property صحيحة، فدايمًا اطلب من الأداة تعمل *cover* لسيناريو عادي. وشرط عمره ما بيحصل، زي `locked` متوصل بصفر، بيخلي الـ implication صحيحة من غير معنى.

> الـ proof قوي على قد الجملة اللي اتثبتت. خلي حد تاني يراجع الجمل، مش الـ proof.

## تبدأ منين
اختار blocks صغيرة ومهمة: access control، و lock registers، و life cycle، و debug authentication، والـ FIFO بتاع الـ random generator. فيها states قليلة وقواعد "never" واضحة. multiplier كبير أو AES كامل بداية وحشة.

## Exercise
الـ counter `fails` (3 bits) بيعد الـ passwords الغلط. والقاعدة: `lock = (fails == 5)`. وكل password غلط بيعمل `fails <= fails + 1`، حتى وهو مقفول.

1. اكتب الـ property "أول ما يقفل، يفضل مقفول لحد الـ reset".
2. لاقي counterexample.
3. صلّح التصميم، وقول الـ property اللي بتخلي الـ induction يشتغل.

## Solution
1. `lock && !rst |=> lock`.
2. وهو مقفول، password غلط كمان بيدي fails = 6، و lock = 0. الـ solver بيوري ده بعد ست passwords غلط. المهاجم بياخد اتنين states زيادة من غير قفل، وبعد الـ overflow لـ 0 بياخد مجموعة محاولات جديدة كاملة.
3. وقّف العد عند 5، واستخدم `lock = (fails >= 5)`. الـ Invariant: `fails <= 5`. من غير الـ invariant، الـ step كان هيبدأ من القيمة 7 اللي عمرها ما بتتوصل، ومع الـ counter القديم كانت هتعمل overflow.
