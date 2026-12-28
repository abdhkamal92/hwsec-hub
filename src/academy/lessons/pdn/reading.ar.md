شبكة الـ supply بتوصّل كل حاجة على الـ chip ببعض. وده بيخليها channel ما حدش رسمه في الـ block diagram. هنا هنستخدم الـ PDN models المعتادة عشان نقدّر إيه اللي بيتسرب، وكل حماية بتعمل إيه.

## الجار بيشوف إيه
تيار معتمد على الـ secret اسمه ΔI بيعدي في الـ impedance المشترك Z وبيدي voltage اسمه ΔV = ΔI·Z. مثال: فرق 1 mA و 50 mΩ من الـ grid المشترك بيدوا 50 µV. شكلها مالهاش ضرر. بس sensor بيعمل average لـ N samples بيتحسن بـ √N. مع noise يساوي 1 mV وإشارة 50 µV، حوالي 32 × (1/0.05)^{2} = 12,800 samples بيظهروها. على 100 MHz ده بياخد 128 µs.

الـ sensor مش محتاج analog circuit. delay line من logic عادي تعتبر واحد: لما الـ supply ينزل، الـ edge بتمشي مسافة أقل في الـ clock period. على FPGAs بيشترك فيها كذا مستخدم، ده كان كفاية عشان يطلّعوا AES key من تصميم جار.

## نفس السكة بالعكس
آلاف ring oscillators بيشتغلوا مع بعض بيسحبوا تيار بسرعة. الـ voltage بينزل بسبب L·di/dt، وبسبب الـ resonance بين package inductance و on-chip capacitance. مع L = 100 pH و C = 100 nF، الـ resonance عند 1/(2π√(LC)) = 50 MHz. تشغيل وقفل الحمل على الـ frequency دي بالظبط بيدي أعمق نزول بأقل تيار. والـ logic بتاع الجار بيفوّت الـ timing: يعني fault attack من software.

## الحمايات وفيزيتها
| الحماية | بتضعّف إيه | نقطة الضعف |
| Decoupling capacitor | الـ frequencies العالية | مالوش فايدة تحت 1/(2πRC)، والـ local EM لسه موجود |
| On-chip regulator (LDO) | لحد الـ loop bandwidth بتاعه | الـ pass device لسه بيسحب تيار الحمل |
| Switched capacitor supply | بيفصل الـ pin عن الحمل | الشحنة في آخر كل cycle بتوري المجموع |
| Randomised clock or load | محاذاة الوقت | averaging, realignment |

التالتة تستاهل ملاحظة. الـ flying capacitor بيتشحن من الـ pin، وبيتفصل، وبعدها بيغذي الـ core. الـ pin عمره ما بيشوف الـ core مباشرة. بس الـ capacitor بيرجع وفيه شحنة باقية معتمدة على الاستهلاك. لازم يتفرّغ لمستوى ثابت قبل ما يتشحن تاني، وده بيضيّع طاقة عن قصد.

الـ LDO غالبًا واخد أكبر من حقه. في الـ linear regulator، تيار الدخول بيساوي تيار الخروج زائد ثابت. اللي بيعمله filter هو الجزء السريع.

## الـ Substrate والحرارة والأسلاك
العزل في deep n-well و guard rings بيقطع سكة الـ substrate. وتوصيلهم مهم: guard ring متوصل بالـ noisy ground بيحقن بدل ما يحمي. والأسلاك الطويلة المتوازية بيحصل بينها coupling مباشر. اعمل shield للـ secret buses بـ quiet ground، أو حط جنبها redundancy، مش الـ pads.

## الـ Twin rails
الـ Dual-rail logic مع precharge بيقلّب سلك واحد بالظبط من اتنين كل cycle، مهما كانت الـ data. التيار ثابت لو السلكين ليهم نفس الـ capacitance. mismatch يساوي 5 % بينهم بيسيب 5 % من الإشارة الأصلية، يعني 400 ضعف traces، مش ما لا نهاية. الـ routing لازم يبقى matched زي الـ differential pair، لآلاف الـ nets. والـ area بتتضاعف تقريبًا أو أكتر. عشان كده الـ masking منتشر أكتر في الـ digital logic.

> كل impedance مشترك هو channel. يا تشارك أقل، يا تتأكد إن التيار مش عارف الـ secret.

## Exercise
crypto core بيسحب تيار معتمد على الـ secret قيمته 2 mA. الـ grid المشترك 40 mΩ. والـ regulator بيضعّف بـ 20 dB عند الـ frequency المهمة.

1. الإشارة عند الـ node المشتركة كام، قبل وبعد؟
2. عدد الـ traces بيزيد بمعامل كام؟
3. sensor كان محتاج 5,000 traces قبلها. دلوقتي ياخد وقت قد إيه، على 10,000 traces في الثانية؟

## Solution
1. القيمة 80 µV، وبعد 20 dB (معامل 10 في الـ amplitude) بتبقى 8 µV.
2. الحسبة 10^{2} = 100.
3. محتاج 500,000 traces، يعني 50 ثانية. التضعيف بيشتري وقت، وهو قاعدة كويسة للـ masking. لوحده ما بيحميش key بيستخدم سنين.
