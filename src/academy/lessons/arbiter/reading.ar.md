الـ arbiter PUF هو أكتر delay PUF اتدرس، وأول درس في إن unclonable مش معناها unpredictable. هنا هنستنتج الـ model اللي بيكسره، وبعدها نبص على الـ layout، وهو اللي بيقرر هيشتغل أصلًا ولا لأ.

## الـ circuit
نسختين من edge واحدة بيجروا في n stages. في كل stage، الـ challenge bit بيقرر الـ paths تمشي straight ولا cross. وفي الآخر latch بيقرر أنهي edge وصلت الأول. فيه 2^{n} challenges، يعني 1.8 × 10^{19} مع n = 64. ومن الرقم ده جه الأمل إن ما حدش هيقدر يسجلهم كلهم. صح، ومالوش علاقة بالموضوع.

## الـ model
خلي stage رقم i يضيف delay difference على الفرق الجاري D. الـ Straight: D → D + p_{i}. الـ Crossed: D → −D + q_{i}. لما نفك التكرار، ونكتب الـ challenge bits كـ c_{i} = ±1، بيطلع

```
x_i = c_i · c_(i+1) · ... · c_n          (x_(n+1) = 1)
D   = w_1 x_1 + w_2 x_2 + ... + w_(n+1) x_(n+1)
response = sign(D)
```

يعني 64 stages فيهم بس **65 رقم**. الـ response قاعد على ناحية أو التانية من مستوى مسطح في 65 بُعد. وإنك تلاقي مستوى زي ده من أمثلة دي أقدم مشكلة في الـ machine learning: الـ logistic regression بيعملها في أقل من ثانية.

فيه قاعدة مفيدة من الأبحاث: خطأ التوقع بينزل تقريبًا مع ε ≈ 0.5 (n + 1)/N. لما N = 640: الحسبة 0.5 × 65/640 = 5.1 %، يعني 95 % صح. ولما N = 18,000: بيبقى 0.18 %، يعني أكتر من 99.8 %.

> حجم الـ challenge space مش هو الأمان. الأمان هو عدد المجاهيل اللي وراه.

## الواحد الكويس شكله إيه
| المقياس | معناه | المثالي |
| Uniqueness | المسافة بين اتنين chips على نفس الـ challenge | 50 % |
| Reliability | نفس الـ chip مع تكرار القراية | 100 % |
| Uniformity | نسبة الوحايد في chip واحد | 50 % |

مع 1 mV أو 1 ps من الـ noise عند الـ latch، الـ challenges اللي |D| فيها قريبة من صفر مش موثوقة. لو سألت بس challenges الـ |D| بتاعتها كبيرة، الـ reliability بتتحسن. وبتقول للمهاجم حاجة كمان، لأن معرفة أنهي challenges مستقرة دي معلومة عن الـ weights. وفيه هجوم في الدرس الجاي بيستخدم ده بالظبط.

## الـ layout هو اللي بيقرر
الفرق بتاع الـ random mismatch لكل stage يمكن picosecond. وأي فرق *systematic* مشترك بين كل الـ chips، فبيدمر الـ uniqueness. افترض إن الجزء العشوائي من D الـ standard deviation بتاعه σ = 10 ps في المجموع، والـ routing بيضيف 10 ps ثابتة. يبقى P(1) = Φ(1) = 84 % على كل chip. اتنين chips بيتفقوا باحتمال 0.84^{2} + 0.16^{2} = 73 %، يعني الـ uniqueness بقت 27 % بدل 50 %.

اللي الـ analog layout engineer بيعمله من غير تفكير ضروري هنا: أسلاك متطابقة للـ path-ين ومعاها الـ vias، و dummies على الأطراف، ونفس الـ orientation، و common centroid للأزواج، ونفس كثافة الـ metal فوقهم، و latch متماثل بـ loads متماثلة. الـ automatic place and route مش بيدي أي حاجة من دول. وعلى الـ FPGAs، اللي الـ routing فيها ما ينفعش يبقى متماثل، الـ arbiter PUFs ضعيفة للسبب ده.

وفيه قلبة تستاهل تفكر فيها. في الـ analog design العادي، الـ mismatch هو اللي بتحاربه بإنك تكبّر الـ area: σ(ΔV_{th}) = A_{VT}/√(WL). في الـ PUF الجزء العشوائي هو الإشارة، فالـ devices صغيرة. والجزء الـ systematic لسه هو العدو.

## Exercise
الـ arbiter PUF فيه 128 stages.

1. الـ model فيه كام weight مجهول؟
2. قدّر عدد الـ challenge-response pairs عشان توقع 98 %، باستخدام ε ≈ 0.5 (n + 1)/N.
3. الـ authentication بتستخدم 100 pairs كل مرة، وفيه حد بيتنصت. بعد كام authentication الـ model يبقى جاهز؟
4. لو ضاعفت الـ stages لـ 256، ده بيحل المشكلة؟

## Solution
1. 129.
2. الحسبة N = 0.5 × 129/0.02 = 3,225.
3. بعد حوالي 33 authentication.
4. لأ. العدد المطلوب بيتضاعف لحوالي 6,400، يعني 65 authentication، والـ challenge space بيتربّع. المجهود بيكبر linear. المطلوب non-linearity مش طول، والدرس الجاي بيوري تمنها.
