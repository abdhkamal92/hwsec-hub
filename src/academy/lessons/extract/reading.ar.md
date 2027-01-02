الدرس ده مش محتاج خلفية في AI infrastructure. محتاج فكرة الـ weights من درس 18.1، والـ arbiter PUF من Module 7 مقارنة مفيدة.

## نبدأ من الصفر
الـ **model** بيحول input لـ output بأرقام متعلمة اسمها **weights**. شركات كتير ما بتديكش الـ weights، بتديك **API**: تبعت request على الشبكة ويرجعلك answer. من برا الموديل **black box**.

الإجابة ممكن تكون **label** بس ("cat")، أو معاها **confidence scores** (cat 0.90، dog 0.10)، ودي بتقول القرار كان قريب قد إيه.

التشبيه: تدوق الأكلة وتعيد الوصفة. بيقف عند إن المهاجم يقدر يبعت ملايين الأسئلة المختارة بدقة ويقيس كل إجابة بالظبط.

| المصطلح | معناه |
| API | طريقة محددة البرامج تسأل بيها خدمة |
| Black box | الباين بس inputs و outputs |
| Weight theft | ملف الـ weights نفسه يتاخد |
| Model extraction | السلوك يتنسخ عن طريق queries |
| Distillation | تدريب student على outputs من teacher |

ليه ده ممكن؟ الموديل function بترد كل ما تسأل، والأسئلة والإجابات المتسجلة هي بالظبط شكل الجدول اللي بيتدرب عليه موديل جديد، والخدمة هي اللي بتعمل الـ labelling للمهاجم. والأسئلة مش لازم تكون عشوائية: اختيار inputs قريبة من الحد بين إجابتين بيدي معلومة أكتر في كل query (**active learning**)، زي ما الـ binary search بيلاقي threshold بمحاولات قليلة.

## سرقتين مختلفتين
Weight theft بتاخد الملف من الـ storage أو الـ memory أو عن طريق side channels (درس 18.6)، والتشفير والـ access control وحماية الـ hardware بتساعد. الـ **extraction** بتسيب الملف مكانه وتستخدم الخدمة زي أي عميل، وتشفير الملف ما بيعملش حاجة قصادها.

## أبسط حالة
في y = w1·x1 + w2·x2 + b، الـ query (0, 0) بترجع b، وبعدين (1, 0) و (0, 1) يطلعوا w1 و w2. تلات أسئلة ونسخة مطابقة. Tramèr وزمايله (2016) طبقوا حل المعادلات وطرق شبهه على prediction services حقيقية. شيل الـ scores بيغلي الـ extraction بس ما بيمنعهاش.

## الـ networks
الـ network الكبيرة ما تتحلش مباشرة، فالمهاجم يجمع أسئلة وإجابات ويدرب **substitute** عليهم. النسخة مش لازم تكون مطابقة، كفاية تكون مفيدة. في Knockoff Nets (2019) اتنسخت image models بصور مختلفة عن training data الأصلية. وهجوم الـ arbiter PUF هو نفس الفكرة على موديل بسيط جدًا.

## Language models
نسخ LLM كبير من إجاباته صعب جدًا، بس أجزاء ممكن تتسرب: Carlini وزمايله (2024) استخرجوا الـ final projection layer لـ Ada و Babbage من OpenAI عن طريق الـ API بأقل من 20 دولار، وده كشف الـ hidden dimensions. والشركات غيرت الـ APIs بعدها.

## ليه ده مهم
توفير تكلفة التدريب، ونسخ منتج، والحصول على هدف خاص للتجربة. الـ adversarial examples اللي بتتحسب على النسخة غالبًا **بتنقل** للأصلي.

## الدفاعات وحدودها
| الدفاع | بيساعد في | حدوده |
| label بس أو scores مقربة | معلومة أقل في كل query | العميل الشريف بياخد أقل |
| authentication و rate limits | جمع أبطأ | حسابات كتير |
| مراقبة أنماط الأسئلة | كشف الجامعين | المهاجم الحريص شكله عادي |
| watermarks و fingerprints | إثبات إن النسخة منك | إثبات مش منع |
| العقد والقانون | عواقب | بعد ما يحصل |

## في الواقع
شركة بتبيع classifier لعيوب الـ wafers، وعميل فجأة بعت ملايين الصور شكلها مولد. رد متزن: وقف إرجاع الـ scores، حط limit، راجع العقد، احتفظ بالـ logs، وكلم العميل قبل ما تتهمه.

## المصادر
- [Tramèr et al.: Stealing Machine Learning Models via Prediction APIs](https://arxiv.org/abs/1609.02943)
- [Knockoff Nets (CVPR 2019)](https://doi.org/10.1109/CVPR.2019.00509)
- [Carlini et al.: Stealing Part of a Production Language Model](https://arxiv.org/abs/2403.06634)

## Exercise
خدمة عليها logistic regression بـ 20 input features وبترجع p = 1/(1 + e^{−(w·x + b)}).

1. كام مجهول؟
2. إزاي query واحدة بـ p تديك معادلة خطية؟
3. سعر مفترض: 0.01 دولار للـ query. الـ extraction المطابقة تكلف كام، وإيه اللي يتغير لو بترجع الـ label بس؟

## Solution
1. 20 weight و 1 bias، يعني 21.
2. ln(p / (1 − p)) = w·x + b. كل query بـ x مستقلة بتدي معادلة خطية.
3. 21 query يعني 0.21 دولار. مع الـ labels بس مفيش معادلات، بس النقطة على أنهي ناحية من الـ boundary، فمحتاج أسئلة أكتر بكتير، والنتيجة تقريبية.
