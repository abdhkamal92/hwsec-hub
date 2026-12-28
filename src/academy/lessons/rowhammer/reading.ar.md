الـ Rowhammer مشكلة reliability بقت هجوم. لـ analog engineer دي أوضح حالة في الكل: charge على capacitor صغير، وجار بيزعجه. هنا هنمشي ورا الـ charge، وسباق التسلح، وتشفير الـ memory بيضيف إيه وما بيضيفش إيه.

## الـ cell وميزانيتها
الـ DRAM cell بتخزن bit كـ charge على capacitor حوالي 10 fF أو أقل، ورا access transistor واحد. الـ leakage بيفضّيه، فكل row بيتعمل لها refresh كل 64 ms (كل 32 ms في الحرارة العالية، وده كمان الـ default في DDR5). التصميم بيضمن إن الـ charge يعيش المدة دي، *لو الجيران هاديين*.

كل activation لـ row بيحرك الـ word line بتاعتها وبيزعج الـ rows اللي جنبها. electrons بتتزق أو بتتحبس قرب المنطقة المشتركة، وشوية charge بيضيع من الـ victim cell. activation واحدة ما بتعملش حاجة. لكن عشرات الآلاف منها جوه refresh window واحدة ممكن تنزّل cell ضعيفة تحت الـ sensing threshold.

الموضوع بيسوء هندسيًا مع الـ scaling. دراسات منشورة قاست أقل عدد activations بيقلب bit: حوالي 139,000 في أول DDR3 parts، وأقل من 10,000 في بعض LPDDR4 parts الأحدث.

## بيدخل كام activation
الـ row ممكن يتعمل لها activation مرة كل row cycle time، وده t_{RC}، حوالي 46 ns:

```
64 ms / 46 ns = 1.39 million activations per window
```

ده أعلى بكتير من الـ threshold، وعشان كده الـ software لوحده يقدر يعملها. البرنامج محتاج بس يعدي من جنب الـ cache، بإنه يعمل flush للـ lines أو يختار عناوين بتطرد بعضها. الـ double-sided hammering بيستخدم الجارين الاتنين بتوع الضحية، فالإزعاج بيتجمع على row واحدة.

## من bit واحد لجهاز كامل
الـ flip العشوائي crash وخلاص. الهجوم محتاج flip في مكان مفيد. الهدف الكلاسيكي هو page table entry: الـ bits اللي بتقول البرنامج يشوف أنهي physical page. المهاجم بيملا الـ memory بـ page tables، ويقلب address bit واحد، وبشوية حظ الـ entry بقت بتشاور على page table تانية المهاجم يقدر يكتب فيها. من هنا كل الـ physical memory مفتوحة. وفيه أهداف تانية زي bit في RSA public modulus، بيخليه سهل يتحلل، و weights بتاعت neural network.

## سباق التسلح
| الدفاع | الفكرة | حصل إيه |
| Faster refresh | window أقصر | بيكلف power و bandwidth، وبيقلل العدد خطيًا بس |
| ECC | يصلح single flips | كذا flip في word واحدة بيعدوا، ووقت التصليح بيسرّب |
| TRR في DDR4 | يعمل refresh لجيران الـ rows اللي شكلها مشغول | TRRespass (2020): many-sided patterns بتغرّق الـ tracker الصغير |
| Improved sampling في DDR5 | تتبع أصعب يتوقع | Phoenix (2025) اتزامن مع نمط الـ refresh على الـ modules المختبرة |
| PRAC في DDR5 الجديد | counter لكل row وإنذار | بيعد بالظبط، وبيكلف timing و cell area |

الضعف المشترك في الجيل الأول كان *approximate* tracker بقواعد سرية. المهاجمين قاسوا القواعد. الـ counter لكل row هو أول طريقة فيها ضمان تقدر تتناقش فيه.

## قراية الـ memory بدل تغييرها
فيه مهاجم تاني قاعد على الـ memory bus، بـ probe أو interposer board صغيرة. الـ memory encryption بترد على ده، بس التفاصيل مهمة. الـ server processors الكبيرة بتشفّر بـ key و tweak معتمد على *العنوان*، من غير version counter. يعني:

- نفس القيمة في نفس العنوان بتدي دايمًا نفس الـ ciphertext، فاللي بيتفرج بيشوف إمتى قيمة رجعت.
- ciphertext قديم، لو اتكتب تاني بعدين، بيتفك صح. مفيش freshness.

في 2025، باحثين ورّوا interposers بأقل من خمسين دولار استخدمت ده بالظبط عشان تكسر ضمانات الـ server enclaves.

> الـ refresh بيحمي من الوقت. والـ ECC بيحمي من الحوادث. ولا واحد فيهم اتصمم ضد خصم بيختار الـ access pattern.

## دروس لـ memories بتاعتك
الـ embedded SRAM ما بتعانيش من Rowhammer، بس طريقة التفكير بتتنقل. اسأل عن كل storage cell: اتراجعت ضد أنهي نشاط للجيران، وهل الـ software يقدر يعمل pattern أسوأ من اللي الـ characterisation بتاعك عمله. الـ worst case للـ security مش corner في process و voltage و temperature. ده *برنامج*.

## Exercise
module فيه t_{RC} = 46 ns، و refresh window تساوي 32 ms، وأضعف cell فيه بتقلب بعد 20,000 activation لجيرانها في المجموع.

1. بيدخل كام activation في window واحدة؟
2. كام ضحية مختلفة ممكن يتعمل لها hammering في window واحدة، double-sided؟
3. الـ refresh rate اتضاعف. ده بيوقف الهجوم؟ وأنهي refresh window كانت هتوقفه؟

## Solution
1. الحسبة 32 ms / 46 ns ≈ 696,000.
2. كل ضحية محتاجة 20,000 activation، يعني حوالي 34 ضحية.
3. مع 16 ms لسه بيدخل حوالي 348,000 activation، يعني 17 مرة أكتر من المطلوب. الـ window كانت لازم تبقى أقصر من 20,000 × 46 ns = 0.92 ms، وده 35 مرة refresh أكتر من دلوقتي. الـ memory مش هتعمل حاجة تانية تقريبًا. عشان كده العد لكل row هو الاتجاه العملي الوحيد.
