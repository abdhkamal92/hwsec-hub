الـ Correlation power analysis هي الأداة الأساسية في تقييم الـ side channels. هنا هنكتب الإحصاء بتاعها، عشان تقدر تقدّر مجهود الهجوم قبل ما يبقى عندك chip، وتحكم الـ countermeasure تستاهل قد إيه.

## الإشارة جاية منين
الـ CMOS node اللي بتطلع من 0 لـ V_{DD} بتسحب charge قدره C·V_{DD} من الـ supply. و register من تمن bits بـ 10 fF لكل bit عند 1 V بيسحب لحد 80 fC لما كل الـ bits تطلع. عدد الـ toggles في كل clock edge معتمد على الـ data، فالتيار كمان معتمد عليها. وفيه موديلين بسيطين بيوصفوا ده:

- **Hamming weight**، HW(v): مناسب لـ precharged buses بتبدأ كل cycle من حالة معروفة.
- **Hamming distance**، HD(old, new) = HW(old ⊕ new): مناسب لـ registers بيتكتب فوقها.

لـ byte متوزع بالتساوي، الاتنين الـ mean بتاعهم 4 والـ variance يساوي 8 × ¼ = 2.

## الهجوم في خمس سطور
```
for each trace i:           known plaintext byte p_i
for each guess k in 0..255: h_i,k = HW( Sbox(p_i xor k) )
for each time sample t:     r_k(t) = correlation( h_k , trace(t) )
the right key gives the highest |r|, at the time where it is used
repeat for the 16 bytes:    16 x 256 guesses, not 2^128
```

الـ S-box مهمة. هي non-linear، فالتخمين اللي غلط في bit واحد بيتوقع حاجة مختلفة تمامًا. لو هاجمت الـ input بتاع الـ S-box، قبلها، التخمينات الغلط بيبقى الـ correlation بتاعها قريب من الصح.

## كام trace
اكتب الـ sample المتقاس كـ L = a·HW + noise. الـ signal-to-noise ratio هو SNR = Var(a·HW)/Var(noise)، والـ correlation للـ key الصح هو

```
ρ = 1 / sqrt(1 + 1/SNR)
```

عدد الـ traces عشان تفرق بشكل موثوق تقريبًا N ≈ 28/ρ^{2} لما ρ صغيرة (بثقة 99.99 %، من Fisher's transform).

| SNR | ρ | N |
| 1 | 0.71 | حوالي 40 |
| 0.1 | 0.30 | حوالي 300 |
| 0.01 | 0.10 | حوالي 2,800 |
| 0.001 | 0.032 | حوالي 28,000 |

ومنها بيطلع القانون العملي: **لو ρ نزلت للنص، المهاجم محتاج أربع أضعاف الـ traces.** countermeasure بتقلل الـ amplitude عشر مرات بترفع N مية مرة. ده مفيد، بس مش إثبات أمان، لأن تسجيل 10^{6} traces بياخد ساعات مش سنين.

## الـ TVLA كاشف دخان
الـ Test Vector Leakage Assessment بيقارن traces بـ fixed input مع traces بـ random inputs، بـ Welch's t-test عند كل sample. لو |t| > 4.5 يبقى المجموعتين مختلفين، باحتمال false alarm حوالي 10^{-5} لكل sample. وفيه تلات تحذيرات:

- مع 100,000 sample في الـ trace، متوقع حوالي false alarm واحد. كرر الاختبار بـ data جديدة واطلب نفس المكان.
- الرسوب بيقول إن الـ *data* بتفرق، مش إن الـ *key* ممكن يطلع.
- النجاح بيقول بس إن الاختبار ده، بعدد الـ traces ده، ما شافش حاجة.

## الـ Templates: استخدم توأم
لو معاك جهاز إنت متحكم فيه، تقدر تتعلم الـ mean والـ covariance بتاعت الـ noise لكل قيمة، وبعدها تصنّف trace واحدة من الضحية. الـ profiled attacks محتاجة traces أقل بكتير من الهدف. وهي السبب إن التقييمات بتفترض إن المهاجم يقدر يشتري نفس الـ chip.

> الـ traces المطلوبة ∝ 1/ρ^{2}. كل hiding countermeasure محاولة تخلي ρ صغيرة. الـ masking بس هو اللي بيغير الأس.

## تبص على إيه في الـ layout بتاعك
التسريب بيتولد لما net معتمدة على secret شايلة capacitance كبيرة: buses طويلة، و registers عريضة بـ fan-out عالي، و output drivers. أول حاجة تقللها هي الـ capacitance على الـ nets دي. الـ on-chip decoupling والـ regulator بيفلتروا التيار عند الـ pin، بس EM probe فوق الـ die بيشوف الـ loop المحلي قبل الفلتر.

## Exercise
معمل قاس ρ = 0.08 على الـ AES بتاعك من غير حماية.

1. قدّر عدد الـ traces بـ N ≈ 28/ρ^{2}.
2. ضفت noise generator بيضاعف الـ standard deviation بتاعت الـ noise. الـ N بقى كام تقريبًا؟
3. الـ noise generator بيكلف 15 % power زيادة. تقبله كـ countermeasure وحيد لمنتج المهاجم يقدر يسجل منه 100 traces في الثانية؟

## Solution
1. الحسبة 28/0.0064 = 4,375 traces.
2. الـ noise variance زاد أربع مرات، فالـ SNR نزل على 4. ولما الـ SNR صغير، ρ ≈ √SNR، فـ ρ بتنزل للنص يعني 0.04، و N بيبقى حوالي 17,500.
3. الـ 17,500 traces على 100 في الثانية بياخدوا 175 ثانية، حوالي تلات دقايق، بدل 44 ثانية. لأ. الـ noise بيدعم الـ masking، وهناك تأثيره بيترفع لأس، لكن لوحده بيشتري دقايق بس.
