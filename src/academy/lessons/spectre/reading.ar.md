الـ Spectre مش bug في processor واحد. هو نتيجة قرار تصميم كل الـ processors السريعة بتشترك فيه: اشتغل لقدام، وارمي النتايج لو ما طلعتش محتاجها. هنا هتشوف الآلية بالتفصيل، وإزاي تفكر في الدفاعات.

## ليه الـ processors بتخمّن
الـ load من الـ main memory بياخد حوالي 80 ns، يعني حوالي 300 cycles على 4 GHz. لو فيه branch معتمد على القيمة دي، الـ processor اللي بيستنى بيخسر أكتر من ألف instruction. فبيتوقع الاتجاه ويكمل. ولو التوقع طلع غلط، الـ registers والـ memory writes بيرجعوا لورا. من ناحية الـ *architecture* كأن مفيش حاجة حصلت. لكن الـ *microarchitecture* (الـ caches والـ predictors والـ buffers) بتحتفظ بآثار.

## الـ Variant 1، خطوة بخطوة
```
if (x < len)                    // len is not in the cache: slow
    y = probe[ array[x] * 4096 ];
```

1. **درّب.** نادي بـ x سليم كذا مرة. الـ predictor بيتعلم "taken".
2. **جهّز.** اعمل flush لـ len ولكل الـ probe من الـ cache.
3. **هاجم.** نادي بـ x بيشاور على secret byte بره الـ array. وإنت مستني len، الـ processor بيقرا array[x]، وياخد السر s، ويحمّل probe[s × 4096].
4. **الرجوع.** len وصلت، والـ check فشل، و y اترمت. الـ line بتاعت probe[s × 4096] فضلت في الـ cache.
5. **قيس.** احسب وقت الـ load من كل مكان من الـ 256. واحد فيهم سريع. ورقمه هو s.

الرقم 4096 بيحط كل مرشح في page لوحده، عشان الـ prefetcher ما يشوّشش النتيجة.

الكود *صح*. الـ bounds check موجود. ومفيش تنفيذ متسلسل بيقرا بره الحدود أبدًا. عشان كده الاختبار وأغلب الإثباتات على البرامج ما بتشوفوش.

## العيلة
| الاسم | مين اللي اتضحك عليه | إيه اللي بينفع |
| Spectre v1 | اتجاه الـ branch | barriers أو masks بعد الـ check |
| Spectre v2 | هدف الـ indirect jump | retpolines، و predictors مقيدة ومتعملها flush |
| Meltdown | ولا حد: الـ data بتتبعت قبل الـ permission fault | page tables منفصلة، hardware متصلح |
| MDS وشبهه | data قديمة في buffers داخلية | تفضية الـ buffers عند التبديل |

الهجمات من نوع Meltdown اتصلحت في الـ silicon الجديد: ما تبعتش data البرنامج مش مسموح له يشوفها. والهجمات من نوع Spectre فاضلة، لأن التوقع نفسه هو الـ feature. و variants جديدة بتظهر باستمرار. في 2025 واحد منهم استخدم التأخير القصير بين تغيير الـ privilege واللحظة اللي الـ predictors بتاعت Intel processors بتاخد بالها منه.

## الدفاعات في الـ software
- الـ **barrier** (اسمه lfence على x86) بعد الـ check بيوقف الـ speculation، وبيكلف الوقت اللي الـ speculation كانت موفراه.
- الـ **index masking** أرخص: احسب mask من المقارنة، من غير branch، وطبقها على x. حتى مع تخمين غلط، x بيفضل جوه الـ array.
- الـ **isolation**. حط الـ secrets في process تانية. الـ browser بيخلي كل site في process لوحده عشان السبب ده.
- **ساعات أسوأ.** الـ timers الخشنة بتبطّأ القياس بس. المهاجمين بياخدوا متوسط، أو بيبنوا ساعة من thread بيعد.

## الدفاعات في الـ hardware
فكرتين بيرجعوا في الأبحاث. الـ *Delay*: ما تسيبش speculative load يغير الـ cache لحد ما تتأكد إنه مطلوب. والـ *Taint*: اسمح بالـ speculation، بس ما تسيبش قيمة اتحملت speculatively تكوّن عنوان. التانية بتخسر سرعة أقل. والاتنين بيورّوا إنك تقدر تكتب عقد زي "الـ data اللي اتحملت speculatively عمرها ما تأثر على الـ timing"، وتراجع الـ RTL عليه.

> إنك ترجّع الـ registers مش كفاية. أي حاجة لمسها التخمين الغلط تبقى output، لو حد يقدر يقيسها.

## الـ Bandwidth
الـ round الواحدة محتاجة كام microsecond للتدريب والـ flushing و 256 timed loads. الهجمات المنشورة بتقرا من مئات الـ bytes لمئات الـ kilobytes في الثانية. key طوله 32-byte مش محتاج أكتر من لحظة.

## Exercise
في ضحية، byte بيتسرب في round واحدة بتاخد 60 µs. الـ round بتدي الـ byte الصح باحتمال 0.7. والـ round الغلط بتدي قيمة تانية عشوائية.

1. key طوله 32-byte ياخد وقت قد إيه بـ 9 rounds لكل byte و majority vote؟
2. الـ array فيها 16 عنصر. اكتب index mask يخلي x بين 0 و 15 من غير branch.
3. ليه الـ mask مش محتاجة barrier؟

## Solution
1. الحسبة 32 × 9 × 60 µs = 17.3 ms. مع تسع rounds، القيمة الصح متوقعة حوالي ست مرات، والغلط متوزع على 255 قيمة، فالتصويت شبه مؤكد.
2. لأن 16 من قوى الاتنين: `x = x & 15`. ولطول عام n، اشتق mask كلها وحايد أو كلها أصفار من الـ borrow بتاع x − n وطبقها على x.
3. الـ mask عبارة عن data dependency. الـ load ما يقدرش يبدأ قبل ما الـ masked index يتحسب، والـ masked index دايمًا جوه الحدود، مهما كان الـ branch predictor مصدّق إيه.
