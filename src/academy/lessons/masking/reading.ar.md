فيه تلات طرق تسكّت بيها سلك عن الكلام: تخليه يقول نفس الحاجة دايمًا، أو تغرّقه في noise، أو تخلي اللي بيقوله مالوش علاقة بالـ secret. أول اتنين اسمهم *hiding*، والتالتة اسمها *masking*. هنا هنشوف ليه الـ masking بس هو اللي بيغير طريقة نمو المجهود، وبيتكسر فين في الـ silicon.

## تقسيم الـ secret
الـ First-order Boolean masking بيخزن secret bit اسمه x كـ two shares:

```
r  = fresh random bit
x0 = x xor r      x1 = r        x = x0 xor x1
```

كل share لوحده عملة عادلة، مهما كانت x. الـ probe أو الـ trace اللي بيشوف share واحد ما بيعرفش حاجة. مع d + 1 shares، المهاجم محتاج معلومات من الـ d + 1 كلهم مع بعض. العمليات الـ linear بتشتغل على كل share لوحده. الصعوبة في الـ AND gate، لأن الضرب بيخلط الـ shares.

## الـ masked AND
عايزين z0 ⊕ z1 = (a0 ⊕ a1)(b0 ⊕ b1) = a0b0 ⊕ a0b1 ⊕ a1b0 ⊕ a1b1. اتنين من الأربع حدود بيخلطوا الـ domains 0 و 1. الـ Domain-oriented masking (DOM) بيجددهم ويخزنهم في register قبل ما يجمعهم:

```
z0 = a0 b0  xor  Reg( a0 b1 xor r )
z1 = a1 b1  xor  Reg( a1 b0 xor r )
```

تمن الـ AND الواحدة: أربع ANDs، وأربع XORs، واتنين registers، و random bit واحد كل cycle، و cycle واحدة latency. مع d + 1 shares، عدد الـ products هو (d+1)^{2} وعدد الـ random bits هو d(d+1)/2.

| Order d | Shares | Products لكل AND | Random bits لكل AND |
| 0 | 1 | 1 | 0 |
| 1 | 2 | 4 | 1 |
| 2 | 3 | 9 | 3 |
| 3 | 4 | 16 | 6 |

## ليه الـ register مش اختياري
شيل الـ registers والـ logic لسه صح. بس بيسرّب. افترض إن الـ random bit r وصل متأخر، فـ a0b1 و a0b0 اتقابلوا الأول عند آخر gate. لكام picosecond الـ gate دي بتحسب a0b0 ⊕ a0b1 = a0(b0 ⊕ b1) = a0·b. يعني الـ output بيقلب حسب الـ b من غير mask. الـ glitch كفاية. الـ register بيضمن إن مفيش قيمة متجمعة قبل ما الـ random bit يبقى جواها.

الـ synthesis هو الخطر التاني. أداة بتحسّن الـ area بتشوف إن r بتروح في z0 ⊕ z1، وممكن تعيد ترتيب الـ logic. الـ masked blocks محتاجة preserved hierarchy و "don't touch" attributes، ومراجعة على الـ netlist *النهائية*.

## بيشتري لك إيه
لو كل share بيسرّب بـ noise variance تساوي σ^{2}، الـ traces المطلوبة بتكبر تقريبًا مع (σ^{2})^{d+1}. قارن نفس الـ noise مع وبدون masking. لو من غير حماية N = 1,000، وزودنا الـ variance بتاعت الـ noise عشر مرات:

- من غير حماية: حوالي 10,000.
- الـ First order: تأثير الـ noise بيتربّع، يعني معامل 100 بدل 10.
- الـ Second order: معامل 1,000.

عشان كده الـ noise والـ masking لازم يبقوا مع بعض. الـ masking من غير noise ممكن يتكسر بـ traces قليلة، لأن جمع اتنين samples نضيفة سهل.

## الـ Coupling بين الـ shares
الإثبات بيفترض إن كل سلك بيسرّب لوحده. في الـ layout، سلكين طوال متوازيين شايلين x0 و x1 بيشتركوا في coupling capacitance. الطاقة لكل transition معتمدة على هل بيقلبوا في نفس الاتجاه، يعني معتمدة على x0 ⊕ x1. وده هو الـ secret. وعدد الأزواج بيكبر بسرعة: 30 سلك فيهم 30 × 29/2 = 435 زوج.

من هنا بتطلع قواعد الـ layout. حط الـ share domains في مناطق منفصلة، وابعد أسلاك الـ shares المختلفة عن بعض أو حط بينهم grounded shield، وما تخليهمش يشتركوا في local supply branch من غير decoupling. وبعدها قيس، لأن الـ extraction مش هيقول إن ده error.

> الـ masking جملة عن الاستقلال. الـ synthesis والـ glitches والـ coupling تلات طرق تخسر بيهم الاستقلال والوظيفة لسه صح.

## Exercise
masked S-box فيها 34 AND gates، first order، يعني two shares.

1. الـ evaluation الواحدة محتاجة كام random bit؟ وكام لـ AES-128 كامل، فيه 200 S-box evaluations (160 للـ data و 40 للـ key schedule)؟
2. الـ core بيشغّل 10 تشفيرات زي دي في الـ microsecond. الـ random generator لازم يطلّع rate كام؟
3. زميلك اقترح يستخدم نفس الـ random bit لكل الـ ANDs في الـ S-box. إيه الخطر؟

## Solution
1. 34 bits، و 34 × 200 = 6,800 bits لتشفير واحد.
2. 68,000 bits في الـ microsecond، يعني 68 Gbit/s. مفيش physical source بيعمل كده. محتاج generator سريع مبني على cipher، والـ seed بتاعه من true source.
3. قيم وسيطة من ANDs مختلفة هيبقى جواها نفس الـ mask. لو اتجمعوا بعدين، بـ logic أو glitch أو coupling، الـ mask بيروح والـ secret بيظهر. إعادة الاستخدام ممكنة، بس مع إثبات للـ circuit دي بالذات.
