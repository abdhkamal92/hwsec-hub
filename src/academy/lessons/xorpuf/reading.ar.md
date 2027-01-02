بما إن الـ arbiter PUF خطي (linear)، المصممين بيضيفوا non-linearity. هنا هنمشي ورا عشرين سنة محاولات ونشوف الحد المشترك: أي حاجة بتصعّب الـ model بتخلي الـ response فيه noise أكتر.

## الـ XOR بين k chains
شغّل k arbiter chains بنفس الـ challenge، واعمل XOR للـ outputs. حاصل ضرب k signs ما بقاش مستوى واحد. مجهود التدريب في الهجوم الـ machine learning الصافي بيكبر تقريبًا مع (n+1)^{k}، يعني exponential في k.

والخطأ بيكبر كمان. لو chain واحدة بتغلط باحتمال e، الـ XOR بيغلط لو عدد فردي من الـ chains غلط:

```
P = ( 1 - (1 - 2e)^k ) / 2

e = 1.5 % :   k = 3 →  4.4 %     k = 6 →  8.4 %     k = 10 → 13.1 %
```

عند 13 % أخطاء، الـ server محتاج bits أكتر بكتير عشان يفرق الجهاز الصح من التخمين. يعني الـ reliability بتحدد k بحوالي عشرة، وعند الرقم ده الهجمات بتلحق.

## هاجم الـ noise
في 2015، الباحث Becker ورّى إن الـ reliability نفسها side channel. اسأل نفس الـ challenge كذا مرة. لو الإجابة بتقلب، يبقى واحدة من الـ k chains الـ |D| بتاعتها صغيرة. دي معلومة عن chain *واحدة*، مش عن الـ XOR. evolutionary algorithm بيدوّر على weights تفسر إمتى الإجابات مش مستقرة، وبيلاقي الـ chains واحدة ورا التانية.

المجهود ساعتها بيكبر حوالي *linear* في k مش exponential. وقعت XOR PUFs كبيرة كانوا فاكرينها آمنة. والدفاع اللي ييجي في البال، إنك تسمح بكل challenge مرة واحدة بس، لازم الـ hardware هو اللي يفرضه، لأن قاعدة في الـ protocol ما بتلزمش مهاجم ماسك الـ chip في إيده. وكمان مش كفاية لوحده: هجوم من 2023 بيختار challenges مرتبطة ببعض ومن غير تكرار، وبيعمل model لـ XOR arbiter PUFs حتى لو إجاباتها ثابتة تمامًا.

## الاقتراحات التانية
| التصميم | الفكرة | الحالة |
| Feed-forward | arbiter داخلي بيظبط stage بعده | اتعمله model بـ evolutionary أو neural methods |
| Lightweight secure | كل chain بتاخد challenge متحول | اتعمله model بالـ machine learning في 2010 |
| Interpose (iPUF, 2019) | output بتاع chain بيتحط جوه challenge الطبقة اللي بعدها | قاوم في الأول، وبعدها اتقسم واتعلموه طبقة طبقة |
| Controlled PUF | hash على الـ challenge والـ response | بيخبي الإجابات الخام، بس الـ helper data بتاعت الـ error correction ممكن تكشف الـ reliability، وساعتها هجوم Becker بينطبق عليه |

آخر سطر نوعه مختلف. لما يكون فيه hash ورا الـ PUF، المهاجم ما بيشوفش raw response bits. والـ hash محتاج bits مظبوطة، فبيدخل error correction و helper data. ولو عندك hash و error correction ومنطقة محمية، يبقى تقدر تخزن key. اللي فاضل من الميزة لازم يتناقش حالة بحالة.

## الـ Strong والـ weak
- الـ **strong PUF** عنده challenges كتير، وإجاباته الخام بتتستخدم في protocol. محتاج مقاومة ضد الـ modelling.
- الـ **weak PUF** عنده challenges قليلة أو واحد، وإجابته عمرها ما بتسيب الـ chip. بيطلّع key. والـ modelling مالوش مكان هنا، لأن مفيش حاجة تتفرج عليها.

كلمة "Weak" مش حكم. كل اللي بيتشحن بكميات كبيرة من النوع ده.

> اسأل عن أي strong PUF جديد: كام parameter مجهول، والمهاجم يقدر ياخد كام pair، وهل اتختبر بمعلومات الـ *reliability*؟

## لو هتنشر في المجال ده
الـ reviewers شافوا تصميمات كتير "machine-learning resistant". التقييم المقنع فيه عدد pairs لحد ملايين، وكذا هجوم منهم اللي بيستخدم الـ reliability، و data من silicon مش من simulation بس، و data منشورة عشان غيرك يجرب. جملة زي "neural network وصلت لـ 55 % بس" بتورّي حدود الشبكة دي مش حدود الـ PUF.

## Exercise
الـ chain الواحدة نسبة الخطأ فيها 2 %.

1. احسب نسبة الخطأ لـ XOR من 4 ومن 8 chains.
2. الـ server بيقبل الجهاز لو 25 % بالكتير من الإجابات غلط. ليه التخمين الصافي لسه بيترفض؟
3. مهاجم عنده model لكل chain دقته 97 %. دقة الـ model بتاع الـ 8-XOR كام، وهل بيعدي؟

## Solution
1. الحسبة (1 − 0.96^{4})/2 = (1 − 0.849)/2 = 7.5 %. والتانية (1 − 0.96^{8})/2 = (1 − 0.721)/2 = 13.9 %.
2. التخمين بيغلط في 50 % من الـ bits. مع 128 bits، الرقم المتوقع 64 بـ standard deviation يساوي 5.7. والحد اللي هو 32 بعيد عنه 5.7 standard deviations.
3. كل chain بتغلط في 3 %، يبقى (1 − 0.94^{8})/2 = (1 − 0.610)/2 = 19.5 % أخطاء. بيعدي، بدقة 80.5 %. الـ threshold اللي بيستحمل noise الـ chip الأصلي بيستحمل كمان model مش مثالي.
