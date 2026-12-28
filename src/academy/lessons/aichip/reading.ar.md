الـ weights بتاعت الـ model من أغلى الملفات اللي chip بيعالجها، ولازم تبقى مكشوفة في الـ memory وهو بيحسب. هنا هنبص على الـ accelerator بأدوات الكورس كله.

## الـ Assets والسكك
| Asset | السكة | اتثبت؟ |
| Architecture | EM and power profile | آه، على أجهزة commercial |
| Weights | correlation analysis للـ multipliers | آه، لـ networks صغيرة |
| الوظيفة الصح | bit flips في الـ memory | آه، على GPU memory |
| User data | محتوى فاضل في الـ memory | آه، عند كذا مصنّع |
| Attestation key | interposer على الـ memory bus | آه، على server platforms |

## الـ Correlation على multiplier
الـ systolic array بيضرب inputs معروفة x في weights سرية w ويجمع. ده وضع درس 5.2: خمّن w (فيه 256 قيمة لـ 8 bits)، واتوقع الـ Hamming distance بتاع الـ accumulator، واعمل correlation.

الفرق في الكمية. الـ AES عنده 16 key bytes، والـ model عنده ملايين الـ weights بتتعالج بالتوازي. لو 256 multiplier شغالين مع بعض، واحد منهم عنده 1/256 من الـ signal variance، يبقى ρ = 1/16 = 0.0625 في أحسن حالة، و N ≈ 28/ρ^{2} = 7,200 traces لمجموعة واحدة. ده ممكن لـ weights مختارة، وممل لمليار. عشان كده المهاجم عمليًا بيفضّل *الـ architecture*، اللي بتبان كنمط واضح مع الوقت. في 2024 اترجعت على commercial edge accelerator، layer ورا layer، بدقة أكتر من 99 % للإعدادات.

## bit واحد كفاية
في الـ 16-bit floating point (فيه 1 sign و 5 exponent و 10 mantissa bits)، الرقم 0.5 الـ exponent بتاعه 01110. لو أعلى exponent bit اتقلب، بيطلع 11110: يعني 2^{15} = 32,768. ده معامل 65,536. وكل المجاميع اللي بعده بيسيطر عليها.

في 2025 باحثين عملوا flips زي دي بـ Rowhammer في GDDR6 memory بتاعت كارت NVIDIA. اتلقى تمن flips على الكارت اللي اختبروه، وواحدة بس في المكان الصح نزّلت دقة network من حوالي 80 % لأقل من 1 %. الـ ECC بيصلح الـ flips الواحدة، وبيكلف شوية memory وسرعة. المفروض يبقى شغال على الكروت المشتركة.

## المستخدم اللي فات ساب إيه
لو الـ GPU ما بيمسحش الـ local memory بين برنامجين، اللي بعده بيقرا الباقي. ده اتثبت في 2024 على أجهزة من كذا مصنّع، لحد إعادة بناء إجابات language model لمستخدم تاني. العلاج بسيط، وهو بتاع درس 14.2: امسح مع كل تبديل. والسبب إنه ما كانش موجود هو الـ performance.

## حماية الـ accelerator
- **الـ Weights متشفرة** بره الـ chip، ومعاها MAC و version، والـ key من الـ root of trust.
- **Attestation** للـ processor *والـ* accelerator مع بعض، و encrypted link بينهم.
- **مراجعات معقولية** في الـ data path: عمل clamping للقيم على المدى اللي اتشاف في الـ training بيوقف الـ 32,768 من غير تكلفة تقريبًا.
- **تسلسل ثابت** مش معتمد على الـ data. تفويت الأصفار بيوفر طاقة، وبيبيّن في الوقت كان فيه كام صفر.

النقطة الأخيرة تعارض أهداف حقيقي. الـ Sparsity من أكتر الـ optimisations فعالية في الـ accelerators الحديثة، وفي نفس الوقت side channel.

> للـ chip، الـ weight مجرد رقم. ولصاحبه هو المنتج. احميه زي الـ key، واقبل إنهم كتير جدًا على إنك تعمل masking للكل.

## Exercise
accelerator فيه 64 multiplier بالتوازي وفيه 8-bit integer weights.

1. إيه أكبر correlation لـ multiplier واحد من غير measurement noise، و N كام؟
2. إيه أقصى تغيير لو أعلى bit في 8-bit two's complement weight اتقلب؟ قارن بالـ 16-bit float.
3. الـ clamping بيحدد الـ activations في [−8, 8]. و weight اتقلب بيدي 20,000. النتيجة بيحصلها إيه؟

## Solution
1. الـ ρ = √(1/64) = 0.125، و N ≈ 28/0.0156 = 1,800.
2. 128 خطوة، نص المدى كله. ومع الـ float المعامل 65,536. الـ quantised models أمتن ضد الـ flips الواحدة.
3. الـ output المتأثر بيبقى 8 بدل 20,000. neuron واحد غلط، والباقي بيكمل. الدقة بتنزل شوية بدل ما تنهار.
