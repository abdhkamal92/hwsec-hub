الـ hardware Trojan تغيير حد تاني عمله في الـ chip بتاعك. هنا هنحط أرقام على ليه الاختبار ما بيلاقيهوش، ونرسم صورة أمينة للي طرق الاكتشاف تقدر تعمله.

## مين يقدر يحط واحد
| المرحلة | مين | يقدر يغير إيه |
| Third-party IP | المورّد | الـ RTL أو الـ netlist، ومعاه معرفة كاملة بالوظيفة |
| Design house | حد من جوه | أي حاجة، بس باينة في الـ reviews |
| EDA tools and scripts | اللي متحكم فيها | الـ netlist بعد آخر مرة إنت بصيت |
| Mask making and fabrication | الـ foundry | الـ layout: cells في المساحات الفاضية، و dopant levels |
| Package and test | شركة التجميع | dies زيادة، أجزاء متبدلة |

لازم تقرر بتثق في مين من دول. والمقارنة بـ golden model محتاجة golden model. والـ IP المتشري مالوش واحد.

## حساب الـ trigger
الـ Trojan ليه trigger و payload. الـ trigger بيتختار بحيث الاختبارات ما توصلوش. خد comparator على 64 bits من الـ data. الـ random test vector بيصيبه باحتمال 2^{−64}. بسرعة 10^{9} vectors في الثانية:

```
2^64 / 10^9 = 1.84 x 10^10 s  =  585 years on average to try them all
half of that for an even chance:  about 290 years, and 63 % after 585
```

الـ trigger بيكلف حوالي 64 XNOR gates و AND tree، يعني يمكن مية gate في تصميم فيه مية مليون. والـ sequential trigger، اللي محتاج كذا حدث بالترتيب، أندر كمان.

والـ payload برضه ممكن يبقى صغير جدًا: multiplexer واحد بيبعت الـ key لـ radio، أو gate واحدة بتجبر الـ privilege bit. والـ payloads اللي بتسرّب بس من side channel ما بتغيرش أي output أصلًا.

## الاكتشاف يقدر يعمل إيه
**قبل الـ silicon.** دوّر على logic عمره ما بيتحرك: signals نشاطها قليل جدًا في الـ simulation، و inputs مالهاش تأثير تقريبًا على الـ outputs. الأدوات دي بتدي قايمة مشتبه فيهم، ومعاها false alarms، لأن الـ error handlers شكلها كده برضه. والـ formal checks على الـ information flow ("الـ key عمره ما يوصل لـ output غير من خلال الـ cipher") بتمسك payload من غير ما تعرف الـ trigger.

**بعد الـ silicon، من غير تدمير الـ chip.** قارن الـ power أو الـ delay أو الـ EM بـ model. الـ Trojan إشارة صغيرة تحت الـ process variation. لو الـ chip بيسحب 100 mA بـ 5 % variation، يبقى 20 idle gates مفيش أمل فيهم. القياس منطقة منطقة بيساعد، لأن الـ variation مرتبطة محليًا والـ Trojan لأ.

**بعد الـ silicon، بالتدمير.** شيل الـ layers، وصوّرها، وقارنها بالـ layout. مع cells زيادة ده بينفع، ودراسة منشورة في 2023 عملته على كذا process node بنتايج كويسة. بس هو بيقول حاجة عن *الـ die ده*.

## تصعيب الزرع
- ما تسيبش مساحة فاضية: املاها بـ logic ليه وظيفة وبيتختبر، زي درس 11.2.
- اقفل التصميم (lock) أو قسّمه (split)، عشان المصنع ما يفهموش. الـ Module 15 بيورّي الحدود.
- راقب وقت التشغيل: block صغير وموثوق بيراجع قواعد زي "مفيش كتابة في الـ key register من user mode".

## الـ Test access باب خلفي جاهز
ما حدش محتاج Trojan لو الـ scan chain مفتوحة. الـ scan بيوصّل كل الـ flip-flops في shift register. مهاجم بيوقف التشفير بعد round واحدة ويطلّع الـ state ياخد الـ key بجبر بسيط. ومن هنا قاعدة module 6: الدخول لـ test mode بيمسح الأول كل الـ secret registers، وفي السوق الـ test port يا محتاج authentication يا مقفول للأبد.

## عد الـ chips بتاعتك
الـ overproduction مش تغيير في التصميم، بس نفس الـ foundry تقدر تعمله. لو كل chip أصلي متعمل له enrolment، بـ PUF response أو key عليه certificate تحت سيطرتك، يبقى الـ chip اللي مش في قايمتك هيتعرف من أول اتصال بالـ server.

> الاختبارات بتورّي إن الـ chip بيعمل اللي المفروض يعمله. الـ security محتاجة الجملة العكسية: إنه *ما بيعملش أي حاجة تانية*، ومفيش اختبار محدود بيثبت دي.

## Exercise
الـ Trojan بيشتغل لما 40-bit field في network packet ياخد قيمة واحدة معينة. الـ test bench بتاعك بيشغّل 10^{7} random packets في الثانية.

1. إيه متوسط الوقت لحد ما الـ trigger يتصاب؟
2. اختبرت أسبوع. إيه احتمال إنك تلاقيه؟
3. المهاجم زوّد شرط إن اتنين packets زي دول لازم ييجوا ورا بعض. إيه اللي بيتغير؟

## Solution
1. الحسبة 2^{40} / 10^{7} = 1.1 × 10^{12} / 10^{7} = 110,000 s، يعني حوالي 30.5 ساعة.
2. الأسبوع 604,800 s، يعني 5.5 أضعاف المتوسط. 1 − e^{−5.5} = 99.6 %. الـ 40-bit trigger اختيار وحش للمهاجم.
3. المتوسط بيكبر لـ 2^{80} packets، يعني 1.2 × 10^{17} s، حوالي أربع مليار سنة. الـ state بتخلي الـ triggers رخيصة والاختبارات مالهاش لازمة، فالبحث لازم يبص على *تركيب* الـ logic مش على الـ outputs بتاعته.
