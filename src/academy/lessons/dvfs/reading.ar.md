الـ power management بيقرر الـ voltage والـ frequency من الـ software. وده بيخليه أداة faults و side channel في نفس الوقت. كـ circuit designer إنت عارف المنحنيات دي. هنا هنشوف المهاجم بيستخدمها إزاي.

## المنطقة الآمنة
كل voltage ليه maximum frequency. بالـ model اللي هو f_{max} ∝ (V − V_{th})^{α}/V، و V_{th} = 0.35 V و α = 1.3، ومتظبط على 2.0 GHz عند 0.9 V:

| Voltage | f_max |
| 0.9 V | 2.0 GHz |
| 0.8 V | 1.73 GHz |
| 0.7 V | 1.43 GHz |

الزوج (V, f) آمن بس لو تحت المنحنى. حدّين *منفصلين*، يعني V ≥ 0.7 V و f ≤ 2.0 GHz، بيسمحوا كمان بالزوج (0.7 V, 2.0 GHz). كل قيمة لوحدها مسموحة، والتركيبة بتكسر الـ timing بحوالي 40 %. المراجعة لازم تبقى على *الزوج*، ولازم تبقى في الـ hardware.

والترتيب وقت الانتقال مهم كمان. لو هتسرّع: ارفع الـ voltage الأول، وبعدها الـ frequency. ولو هتبطّأ: الـ frequency الأول. لو اتنين software threads دخّلوا الخطوات دي في بعض، ممكن تيجي لحظة خطيرة في النص. الـ hardware sequencer بطلب واحد، "روح لـ operating point 3"، بيمنع ده.

## الـ Faults من الـ software
الـ **CLKSCREW** (2017) استخدم التحكم في الـ frequency بتاع موبايل من الـ normal world عشان يلخبط الـ *secure* world، وطلّع key. والـ **Plundervolt** (2019/2020) عمل نفس الحاجة بـ voltage interface مش موثّق ضد SGX enclaves. ما احتاجش oscilloscope، والهجوم كان ممكن يتعمل من بعيد.

الدرس للـ architecture: اللي متحكم في ظروف تشغيل unit موثوقة يبقى جزء من الـ trusted base بتاعها. يا تاخد التحكم من الـ software اللي مش موثوق، يا تدي الـ secure block الـ supply والـ clock بتوعه.

## الـ Frequency كـ side channel
الـ **Hertzbleed** (2022): تحت power limit، الـ processor بيقلل الـ frequency لو الحمل محتاج power كتير. الـ power معتمد على الـ data، فالـ frequency كمان، ومعاها *وقت التشغيل*. constant-time code فجأة بقى وقته بيتغير، لأن عدد الـ cycles ثابت بس مدتها لأ. الهجوم اشتغل على network ضد post-quantum algorithm.

لمصمم الـ hardware الشكل العام هو المهم: كل control loop بيرد على الـ power (الـ DVFS، والـ thermal throttling، والـ droop detectors مع clock stretching) بيترجم power لوقت. والوقت بيتقاس من بعيد.

## الحمايات
| الحماية | شغالة ضد | التمن |
| جدول أزواج مسموحة في الـ hardware | faults من الـ software | المرونة |
| Secure block على domain لوحده | الاتنين | area, level shifters |
| Frequency ثابتة وقت الـ cryptography | الـ side channel | الطاقة |
| Droop detector بيوقف الـ secure block | glitches من كل الأنواع | false alarms |
| Masking | الـ side channel | area, random bits |

> الـ software ممكن *يتمنى* operating point. والـ hardware هو اللي لازم يقرر موجودة ولا لأ.

## Exercise
استخدم الجدول اللي فوق.

1. الـ software ممكن يختار f من {1.2, 1.6, 2.0} GHz و V من {0.7, 0.8, 0.9} V. أنهي أزواج من التسعة مش آمنة؟
2. الـ Ageing والحرارة بيقللوا f_{max} بـ 10 %. أنهي أزواج دلوقتي مش آمنة؟
3. اكتب قاعدة الـ hardware check بحيث تحتاج مقارنة واحدة بس.

## Solution
1. الأزواج (0.7, 1.6) و (0.7, 2.0) و (0.8, 2.0).
2. الحدود بتبقى 1.29 و 1.56 و 1.80 GHz. زيادة عليهم: (0.8, 1.6) و (0.9, 2.0). والزوج (0.7, 1.2) فاضله هامش حوالي 7 % بس. هامش الـ ageing مكانه جوه الجدول.
3. خزّن أقل voltage مسموح لكل frequency، واسمح بالطلب بس لو V ≥ V_{min}(f). وقارن بالـ voltage *المتقاس* مش المطلوب، لأن الـ regulator محتاج وقت.
