قبل الـ silicon، الـ simulator يقدر يوري أغلب التسريب اللي المعمل كان هيلاقيه بعدين. هنا هنشرح الطريقة، وعدد الـ traces، والأهم من ده: النتيجة النضيفة ما معناهاش إيه.

## الـ toggles كأنها power
الـ dynamic energy لكل cycle تقريبًا Σ ½·C_{i}·V^{2} على كل الـ nets اللي بتقلب. أبسط model بيخلي كل الـ C متساوية ويعد الـ flips في الـ registers. ومستويات الدقة:

| المستوى | بيشوف إيه | السرعة |
| RTL, register flips | الـ architecture، وإعادة استخدام الـ registers | سريع جدًا |
| Gate level with delays | الـ glitches | أبطأ 10 لـ 100 مرة |
| Post-layout with extracted C | أحمال الأسلاك، وشوية coupling | أبطأ كمان |
| SPICE | كل حاجة في الـ model | blocks صغيرة بس |

ابدأ من فوق. التصميم اللي بيقع في الـ RTL مش محتاج simulation أكتر.

## أنهي كمية بتسرّب
في core بـ round واحدة كل cycle، الـ state register بيتغير من S_{9} لـ S_{10}، اللي هو الـ ciphertext. لـ byte واحد، بعد ما نعكس آخر round:

```
S9[j]  = InvSbox( C[i] xor k )
hypothesis = HW( S9[j] xor C[j] )      256 guesses for k
```

الأماكن i و j مختلفين بسبب الـ ShiftRows. ونسيان ده هو أشهر سبب إن أول محاولة ما تلاقيش حاجة. مع 2,000 تشفير في الـ simulation، التخمين الصح بيبان لكل byte، والـ main key بيطلع من الـ last round key لما تشغّل الـ key schedule بالعكس.

## كام trace
من درس 5.2: الحسبة N ≈ 28/ρ^{2}. لـ correlation يساوي 0.2 ده بيدي 700، والمعادلة الأدق حوالي 650. في parallel core الـ 15 byte التانيين هم noise. لو كل الـ bytes بتساهم بالتساوي، يبقى byte واحد ليه ρ = √(1/16) = 0.25 حتى في simulation من غير noise، لأن الـ variance بتاعه واحد على ستاشر من المجموع.

وده مفيد: الـ simulation مفيش فيها measurement noise، فهي *أحسن حالة للمهاجم*. لو الـ simulation محتاجة 1,000,000 traces، المعمل محتاج أكتر.

## اختبار نجاح أو رسوب
ما تستناش full key recovery. استخدم الـ fixed-against-random t-test على traces من الـ simulation، بشرط |t| < 4.5، لكل module. بياخد دقايق وممكن يشتغل كل ليلة جنب الـ functional regression.

للـ masked blocks فيه model أشد. في الـ *glitch-extended probing model*، الـ probe على سلك بيشوف كل الـ register outputs اللي بتغذي الـ logic cone بتاع السلك ده. الـ block آمن في first order لو مفيش مجموعة زي دي معتمدة على الـ secret. فيه أدوات بتثبت ده بالظبط لـ blocks صغيرة، من غير traces.

## الـ simulation ما بتشوفش إيه
- الـ coupling بين أسلاك جيران، إلا لو اتعمله extraction و model.
- الـ IR drop، اللي بيربط توقيت share بتيار الـ share التاني.
- الـ package والـ board والـ EM field.
- كل اللي الـ synthesis أو الـ place and route بيغيروه بعد الـ netlist اللي اتعملها simulation.

يبقى خطط لتلات بوابات قبل الـ tape-out: الـ RTL، والـ netlist بعد الـ synthesis، والـ netlist بعد الـ layout. التسريب كتير بيظهر بين الأولى والتانية.

> الـ simulation اللي رسبت حقيقة. والـ simulation النضيفة جملة عن الـ model.

## Exercise
core من غير حماية عنده ρ = 0.25 لـ byte واحد في الـ simulation. وفي المعمل، الـ measurement noise الـ variance بتاعه تلات أضعاف الإشارة الكلية للـ core.

1. قدّر N في الـ simulation بـ 28/ρ^{2}.
2. الـ ρ في المعمل كام؟ الـ byte عنده 1/16 من الـ signal variance.
3. محتاج كام trace هناك؟

## Solution
1. الحسبة 28/0.0625 = 448.
2. الـ variance الكلي هو signal (1) زائد noise (3)، يعني 4. والـ byte عنده 1/16 من 1. يبقى ρ = √((1/16)/4) = 0.125.
3. الحسبة 28/0.0156 = 1,792 traces. أربع أضعاف، لأن ρ نزلت للنص.
