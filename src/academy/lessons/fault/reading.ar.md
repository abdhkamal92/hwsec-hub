الـ fault attack ما بيسمعش. بيخلي الـ chip يحسب حاجة غلط في لحظة متختارة. هنا هنربط الفيزيا بالـ timing closure، وده موضوع إنت عارفه، وبعدها نشوف إزاي نتيجة واحدة غلط بتبقى key.

## الـ Faults كـ timing violation
الـ flip-flop بيمسك data صح لو

```
T_clk  ≥  t_clk-q + t_logic + t_setup
```

الـ sign-off بيراجع ده عند corners محددة. والمهاجم ببساطة بيسيب الـ corner. لـ short-channel transistor، الـ delay ماشي تقريبًا مع t ∝ V/(V − V_{th})^{α}، و α قريبة من 1.3. خد V_{th} = 0.35 V ونزّل الـ supply من 0.9 V لـ 0.65 V:

```
0.9 V :  0.9 / 0.55^1.3 = 0.9 / 0.460 = 1.96
0.65 V:  0.65 / 0.30^1.3 = 0.65 / 0.209 = 3.11      ratio 1.59
```

الـ path اللي فيه 20 % slack بقى محتاج 1.59 × 0.8 = 1.27 clock periods، فبيفشل. والـ paths اللي الـ delay بتاعها أقل لسه بتعدي، يعني *بعض* الـ bits بس هي اللي غلط. الانتقائية دي هي اللي بتخلي الـ fault مفيد.

| الطريقة | الدقة في الوقت | الدقة في المكان | المعدات |
| Voltage glitch | nanoseconds | الـ supply domain كله | transistor و FPGA |
| Clock glitch | cycle واحدة | الـ clock domain كله | محتاج external clock |
| EM pulse | nanoseconds | حوالي millimetre | probe و pulse generator |
| Laser | nanoseconds | حوالي micrometre | package مفتوح و optical bench |

## توقيع RSA واحد غلط
الـ RSA بالـ Chinese remainder theorem بيحسب s_{p} = m^{d} mod p و s_{q} = m^{d} mod q، وبعدها بيجمعهم. أسرع حوالي أربع مرات. لو s_{q} بس هي اللي غلط، التوقيع الغلط s' لسه صح modulo p. يبقى s'^{e} − m من مضاعفات p ومش من مضاعفات q:

```
p = gcd( s'^e − m , n )
```

توقيع واحد غلط وخوارزمية قسمة واحدة بيدوا الـ private key. المهاجم محتاج يعرف m، ومش محتاج يعرف الـ fault عمل إيه.

## الـ Faults في الـ AES
الـ Differential fault analysis مش محتاجة أكتر بكتير. random fault في byte واحد قبل الـ MixColumns بتاعت round 9 بيغير بالظبط أربع ciphertext bytes. وبما إن الـ MixColumns معروفة، فيه فروق معينة بس ممكنة، وكل زوج من ciphertext صح وغلط بيسيب مرشحين قليلين لأربع key bytes. زوجين زي دول لكل column، يعني تمانية في المجموع، غالبًا بيحددوا الـ last round key. و fault قبلها بـ round بيوصل لكل الـ columns، وزوج أو زوجين ممكن يكفوا.

## التفويت بدل الحساب
أكتر هدف منتشر في الواقع مش cryptography أصلًا. هو الـ branch اللي بعد الـ check: "لو الـ signature سليمة، ابدأ". glitch بيخلي الـ processor يفوّت أو يقرا instruction واحدة غلط بيشغّل أي firmware. كده اتفتحت كذا game console و microcontrollers عليها read protection.

> الـ cipher متصمم إن الـ outputs *الصح* بتاعته ما تكشفش حاجة. ما وعدش بأي حاجة عن الغلط.

## إيه اللي بينفع
- **ما تطلّعش نتيجة غلط.** راجع الـ RSA signature بـ e قبل ما تطلع. وللـ AES احسب العكس أو check code.
- **كرّر بشكل مختلف.** اتنين runs متطابقين ممكن يتضربوا بـ glitch-ين متطابقين. غيّر الوقت والـ data path.
- **اعمل encode للقرارات.** استخدم قيم بعيدة عن بعض bits كتير، واعتبر أي قيمة تانية هجوم.
- **راقب الظروف.** sensors للـ voltage والـ clock والضوء، و delay canaries، زي درس 6.2.
- **اتصرف.** عِد الإنذارات في non-volatile memory. الـ glitch محتاج مئات أو آلاف المحاولات عشان يتظبط، والـ chip اللي بيقفل بعد عشر إنذارات بيمنع ده.

## Exercise
عندك RSA بـ p = 11 و q = 13 و n = 143 و e = 7، والرسالة m = 5. التوقيع الصح s = 125، لأن 125^{7} mod 143 = 5. glitch ضرب النص بتاع modulo 13، والجهاز بعت s' = 37.

1. اتأكد إن s و s' متفقين modulo 11 ومختلفين modulo 13.
2. احسب s'^{7} mod 143. مساعدة: 37^{2} mod 143 = 82.
3. لاقي prime factor لـ n.
4. أنهي check واحد في الجهاز كان هيوقف ده؟

## Solution
1. الحسبة 125 mod 11 = 4 و 37 mod 11 = 4. وبالنسبة لـ modulo 13 هم 8 و 11.
2. 37^{2} = 82. 37^{4} = 82^{2} = 6724 mod 143 = 3. 37^{6} = 3 × 82 = 246 mod 143 = 103. 37^{7} = 103 × 37 = 3811 mod 143 = 93.
3. الحسبة 93 − 5 = 88، و gcd(88, 143) = 11. والعامل التاني 143/11 = 13.
4. إنك تحسب s'^{e} mod n قبل الـ output بيدي 93 مش 5. ساعتها الجهاز ما بيبعتش حاجة وبيعد إنذار.
