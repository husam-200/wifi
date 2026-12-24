/* lesson|type|difficulty|question|answer|explanation|slides
   Choice types: the first option is the correct one (shuffled deterministically when loaded). */
export const principlesQ = `
p-signal|mcq|e|ما العلاقة الصحيحة بين التردد والزمن الدوري؟|F = 1/Period;;F = Period;;F = Period²;;F = Amplitude/Period|التردد مقلوب الزمن الدوري.|3
p-signal|calc|e|إذا كان T = 1 µs فكم التردد بوحدة MHz؟|1~0.001~MHz|f = 1/10⁻⁶ = 10⁶ Hz = 1 MHz.|3
p-signal|calc|m|إشارة ترددها 2.5 GHz. احسب الزمن الدوري بوحدة ns.|0.4~0.002~ns|T = 1/(2.5×10⁹) = 0.4×10⁻⁹ s.|3
p-signal|calc|m|عدّ طالب 8 دورات كاملة في 2 ms. ما التردد بوحدة kHz؟|4~0.01~kHz|f = 8 / 0.002 = 4000 Hz = 4 kHz.|3
p-signal|tf|e|زيادة Period مع ثبات بقية الخصائص تعني زيادة التردد.|F|العلاقة عكسية: دورة أطول تعني ترددًا أقل.|3
p-signal|tf|m|يمكن أن تتساوى موجتان في Amplitude وتختلفا في Frequency.|T|السعة والتردد خاصيتان مستقلتان، كما في رسم Low/High Frequency.|3
p-signal|diagram|e|في رسم الشريحة موجتان: Low Frequency وHigh Frequency. ما الذي يميز الثانية؟|عدد دورات أكبر في المدة نفسها;;سعة أكبر فقط;;زمن دوري أطول;;لا يوجد فرق|التردد الأعلى يعني دورات أكثر وPeriod أقصر.|3
p-signal|fill|e|أقصى انحراف للموجة عن خط الصفر يسمى ______ (بالإنجليزية).|Amplitude|السعة هي ارتفاع الموجة عن خط الصفر.|3
p-domains|mcq|e|أي مجال يوضح تغير سعة الإشارة مع الزمن؟|Time domain;;Frequency domain;;Spatial domain;;Code domain|المجال الزمني محوره الأفقي هو الزمن.|4
p-domains|tf|e|يمكن بناء أي إشارة من عدة موجات جيبية تختلف في التردد والسعة.|T|نص الشريحة 4.|4
p-domains|diagram|m|في رسم الشريحة 5 يتحلل الاهتزاز المركب إلى ثلاث موجات. ماذا يظهر بعد FFT؟|ثلاثة خطوط عند ثلاثة ترددات;;موجة واحدة أطول;;خط واحد عند متوسط الترددات;;ضوضاء فقط|لكل موجة جيبية خط عند ترددها وارتفاعه يمثل سعتها.|5
p-domains|fill|m|التحويل السريع من المجال الزمني إلى الترددي يختصر بـ ______.|FFT;;Fast Fourier Transform|ورد اختصار FFT في رسم الشريحة 5.|5
p-domains|wrong|m|صحح المصطلح: «Time Domain — يعرض سعة الإشارة عند كل تردد مكوّن لها».|Frequency Domain;;المجال الترددي|عرض السعة لكل تردد هو تعريف المجال الترددي.|4
p-channels|mcq|m|من الذي يخصص Frequency channel بحسب تعريف المحاضرة؟|A competent frequency assignment authority;;The Wi-Fi client;;The router vendor only;;Any user|القناة تردد تخصصه جهة مختصة لتشغيل محطة أو تطبيق راديوي.|6
p-channels|tf|m|تعريف Frequency channel في المحاضرة يقتصر على شبكات Wi-Fi.|F|التعريف يشمل محطات الراديو والتلفزيون وأي تطبيق RF.|6
p-wavelength|mcq|e|ما تعريف Wavelength؟|المسافة بين نقطتين متماثلتين في دورتين متجاورتين;;عدد الدورات في الثانية;;زمن دورة واحدة;;ارتفاع الموجة|الطول الموجي مسافة، والتردد عدد، والزمن الدوري زمن.|7
p-wavelength|calc|e|احسب الطول الموجي بالمتر عند 2.4 GHz وv = 300,000,000 m/s.|0.125~0.0005~m|λ = 3×10⁸ / 2.4×10⁹ = 0.125 m.|7
p-wavelength|calc|m|احسب الطول الموجي بالسنتيمتر عند 5 GHz (v = 3×10⁸ m/s).|6~0.02~cm|λ = 3×10⁸ / 5×10⁹ = 0.06 m = 6 cm.|7
p-wavelength|calc|h|إشارة طولها الموجي 0.5 m في الهواء (v = 3×10⁸ m/s). ما ترددها بوحدة MHz؟|600~1~MHz|f = v/λ = 3×10⁸/0.5 = 600 MHz.|7
p-wavelength|calc|h|T = 2 ns وv = 3×10⁸ m/s. احسب λ بالمتر باستخدام λ = vT.|0.6~0.002~m|λ = 3×10⁸ × 2×10⁻⁹ = 0.6 m.|7
p-wavelength|wrong|e|صحح المصطلح: «Frequency — المسافة بين قمتين متجاورتين للموجة».|Wavelength;;الطول الموجي|المسافة بين نقطتين متماثلتين هي الطول الموجي.|7
p-wavelength|tf|e|عند ثبات سرعة الموجة، مضاعفة التردد تنصّف الطول الموجي.|T|λ = v/f، والعلاقة عكسية.|7
p-interference|mcq|e|متى يحدث Constructive interference؟|عندما تكون الموجتان In Phase;;عندما يكون فرق الطور 180°;;عندما تتوقف إحداهما;;عندما تكونان متعامدتين|التقاء القمة مع القمة يزيد السعة.|8
p-interference|calc|m|موجتان متساويتا التردد، سعة كل منهما 3 وفرق الطور 180°. ما السعة الناتجة؟|0~0.001~|الموجتان متساويتان ومتعاكستان فتلغي إحداهما الأخرى.|8
p-interference|calc|e|موجتان In Phase سعتهما 2 و3. ما السعة الناتجة؟|5~0.001~|في التوافق تُجمع السعتان: 2 + 3 = 5.|8
p-interference|tf|m|التداخل الهدّام يلغي الإشارة تمامًا دائمًا.|F|الإلغاء التام يتطلب سعتين متساويتين وفرق طور 180°.|8
p-interference|diagram|m|في رسم الشريحة، ما الذي يحدث للسعة عند Out of Phase؟|تنقص (Less Amplitude);;تتضاعف;;يتغير التردد فقط;;لا تتغير|التقاء القمة مع القاع يقلل السعة.|8
p-decibel|calc|e|حوّل 100 mW إلى dBm.|20~0.01~dBm|10 log₁₀(100) = 20 dBm.|9
p-decibel|calc|m|حوّل −30 dBm إلى mW.|0.001~0.00001~mW|P = 10^(−30/10) = 0.001 mW.|9
p-decibel|calc|m|زادت القدرة من 5 mW إلى 50 mW. ما التغير بوحدة dB؟|10~0.01~dB|النسبة 10 ⇐ ‏10 dB.|10
p-decibel|calc|m|ما قيمة 2 W بوحدة dBm (لأقرب منزلتين)؟|33.01~0.05~dBm|2 W = 2000 mW ⇐ ‏10 log₁₀(2000) = 33.01 dBm.|9
p-decibel|calc|h|إشارة 200 mW انخفضت بمقدار 6 dB. كم القدرة التقريبية بوحدة mW؟|50~0.5~mW|−6 dB ≈ القسمة على 4 ⇐ ‏200/4 = 50 mW.|10
p-decibel|calc|e|ما قيمة 1 W بوحدة dBW؟|0~0.001~dBW|10 log₁₀(1/1) = 0.|9
p-decibel|mcq|e|التغير ×10 في القدرة يساوي:|10 dB;;3 dB;;20 dB;;1 dB|من جدول الشريحة 10.|10
p-decibel|mcq|m|أي وحدة تعبّر عن قدرة مطلقة نسبة إلى 1 mW؟|dBm;;dB;;dBi;;Hz|dB نسبة، وdBi كسب هوائي.|9
p-decibel|tf|e|القيمة 0 dBm تعني عدم وجود إشارة.|F|0 dBm = 1 mW.|9
p-decibel|tf|m|القدرة −50 dBm أقوى من −80 dBm.|T|الأقرب إلى الصفر أكبر في القيم السالبة.|9
p-decibel|match|m|صل التغير في القدرة بقيمته.|×2=+3 dB;;÷2=−3 dB;;×10=+10 dB;;÷10=−10 dB|جدول Power Changes في الشريحة 10.|10
p-decibel|wrong|m|صحح الوحدة: «قوة الإشارة المستقبلة كقدرة مطلقة تساوي −60 dB».|dBm|القدرة المطلقة تكتب بوحدة dBm؛ أما dB فنسبة.|9
p-rssi|mcq|e|ماذا يقيس RSSI؟|كم يسمع الجهاز إشارة نقطة الوصول;;نسبة الأخطاء;;عدد العملاء;;عرض القناة|RSSI مؤشر قوة الإشارة المستقبلة.|11
p-rssi|mcq|e|أي قراءة RSSI هي الأقوى؟|−45 dBm;;−60 dBm;;−75 dBm;;−90 dBm|الأقل سلبية أقوى.|11
p-rssi|tf|m|RSSI المرتفع يضمن وحده جودة اتصال ممتازة.|F|إذا كانت الضوضاء مرتفعة أيضًا تبقى SNR منخفضة.|11
p-rssi|fill|e|RSSI = Received Signal ______ Indicator.|Strength|الاسم الكامل: Received Signal Strength Indicator.|11
p-rssi|wrong|e|صحح المصطلح: «RSSI — الفرق بين قوة الإشارة المستقبلة ومستوى الضوضاء».|SNR;;Signal to Noise Ratio|الفرق هو SNR، أما RSSI فقوة الإشارة وحدها.|13
p-sensitivity|mcq|e|أي مستقبل أكثر حساسية؟|−95 dBm;;−85 dBm;;−75 dBm;;−65 dBm|القيمة الأكثر سلبية تعني فهم إشارة أضعف.|12
p-sensitivity|calc|m|RSSI = −72 dBm وحساسية المستقبل −90 dBm. ما الهامش بوحدة dB؟|18~0.01~dB|−72 − (−90) = 18 dB.|12
p-sensitivity|scenario|m|جهاز حساسيته −82 dBm يستقبل إشارة −88 dBm. ما المتوقع؟|لا يفهم البيانات غالبًا لأن الإشارة تحت العتبة;;يعمل بأقصى سرعة;;يزيد RSSI تلقائيًا;;تتحول الإشارة إلى 5 GHz|الإشارة أضعف من الحساسية بمقدار 6 dB.|12
p-sensitivity|tf|e|الإشارة الأعلى من مستوى الحساسية يمكن غالبًا فهم بياناتها.|T|هذا نص تعريف العتبة في الشريحة 12.|12
p-sensitivity|diagram|h|وفق فكرة رسم الشريحة، أي إشارة تصبح غير مفهومة؟|الإشارة التي تقع تحت خط الحساسية;;أعلى إشارة قدرة;;كل إشارة سالبة القيمة بوحدة dBm;;الإشارة الأقرب إلى 0 dBm|خط الحساسية يفصل المفهوم عن غير المفهوم.|12
p-snr|calc|e|RSSI = −54 dBm وNoise = −90 dBm. احسب SNR.|36~0.01~dB|−54 + 90 = 36 dB.|18
p-snr|calc|m|في الشريحة 18 ارتفعت الضوضاء إلى −65 dBm مع RSSI = −54 dBm. ما SNR الجديدة؟|11~0.01~dB|−54 − (−65) = 11 dB.|18
p-snr|calc|h|SNR المطلوبة 25 dB ومستوى الضوضاء −92 dBm. ما أقل RSSI بوحدة dBm؟|-67~0.01~dBm|RSSI = SNR + Noise = 25 − 92 = −67 dBm.|13
p-snr|mcq|e|أي SNR أفضل للاتصال؟|40 dB;;25 dB;;10 dB;;5 dB|الأعلى يعني فرقًا أكبر عن الضوضاء.|13
p-snr|scenario|h|RSSI ثابت عند −54 dBm لكن السرعة انخفضت فجأة عند تشغيل الميكروويف. ما التفسير الأقرب؟|ارتفعت الضوضاء فانخفضت SNR;;ضعفت قدرة إرسال AP;;تغير SSID;;زادت حساسية المستقبل|القوة ثابتة والجودة انخفضت.|18
p-snr|tf|e|وحدة SNR في قانون المحاضرة هي dBm.|F|الفرق بين قيمتين بوحدة dBm يكون بوحدة dB.|13
p-pathloss|calc|m|احسب القدرة المستقبلة: 20 dBm، كابل 2 dB، هوائي 4 dBi، فقد 69 dB، هوائي 4 dBi، كابل 2 dB.|-45~0.01~dBm|20 − 2 + 4 − 69 + 4 − 2 = −45 dBm.|15
p-pathloss|calc|h|في مثال الشريحة 15 زاد فقد المسار 10 dB. ما القدرة المستقبلة الجديدة بوحدة dBm؟|-55~0.01~dBm|−45 − 10 = −55 dBm.|15
p-pathloss|calc|h|TX = 50 mW، كسب كلي 10 dBi، خسائر كلية 90 dB. احسب RX بوحدة dBm (منزلة واحدة).|-63~0.1~dBm|50 mW = 16.99 dBm؛ ‏16.99 + 10 − 90 = −63.01.|15
p-pathloss|tf|e|Path Loss يعتمد على المسافة.|T|مكتوب في الشريحة 15: depends on distance.|15
p-pathloss|mcq|e|أي عنصر يزيد القدرة في ميزانية الوصلة؟|كسب الهوائي;;فقد الكابل;;فقد المسار;;الجدار|الكسب يُجمع والخسائر تُطرح.|15
p-pathloss|scenario|m|RX المحسوب −78 dBm وحساسية المستقبل −75 dBm. أي إجراء منطقي؟|استخدام هوائي أعلى كسبًا ضمن الحدود النظامية;;تغيير SSID;;إخفاء الشبكة;;زيادة طول الكابل|نحتاج إلى 3 dB على الأقل لبلوغ العتبة.|15
p-pathloss|wrong|m|صحح المصطلح: «Gain — انخفاض قوة الإشارة عند مرورها في جدار».|Attenuation;;التوهين|الانخفاض توهين، أما Gain فزيادة.|19
p-obstacles|mcq|e|ما اسم ارتداد الموجة عن سطح معدني؟|Reflection;;Refraction;;Diffraction;;Absorption|الانعكاس ارتداد.|16
p-obstacles|mcq|m|تغير اتجاه الموجة عند دخولها وسطًا مختلف الكثافة هو:|Refraction;;Reflection;;Scattering;;Transmission|الانكسار انحراف عند تغير الوسط.|16
p-obstacles|match|m|صل السلوك بوصفه.|Diffraction=التفاف حول الحافة;;Absorption=تحول الطاقة إلى حرارة;;Scattering=تبعثر في اتجاهات كثيرة;;Transmission=عبور خلال الجسم|سلوكيات الموجة في الشريحة 16.|16
p-obstacles|scenario|m|خزان ماء كبير بين الراوتر والهاتف يضعف الإشارة بشدة. ما السلوك الرئيسي؟|Absorption;;Refraction;;Diffraction;;Modulation|الماء يمتص طاقة الموجات عند 2.4 GHz.|16
p-obstacles|tf|m|عند اصطدام الموجة بجسم قد يحدث أكثر من سلوك في الوقت نفسه.|T|قد ينعكس جزء ويُمتص جزء وينفذ جزء.|19
p-multipath|mcq|m|ما سبب Multipath fading؟|وصول نسخ من الإشارة عبر مسارات مختلفة بتأخيرات مختلفة;;زيادة عدد SSID;;ارتفاع حساسية المستقبل;;استخدام كابل طويل|النسخ تجتمع بنّاءً أو هدّامًا.|17
p-multipath|fill|e|المسار المباشر دون عوائق يختصر بـ ______.|LOS;;Line of Sight|LOS = Line of Sight.|17
p-multipath|diagram|m|في رسم الشريحة 17، ما نوع المسار المنعكس عن المباني؟|NLOS;;LOS;;Backhaul;;Uplink فقط|المسار غير المباشر هو NLOS.|17
p-modulation|mcq|m|ماذا يفعل Demodulation؟|يستخرج البيانات من الموجة الحاملة عند المستقبل;;يضخم الإشارة;;يحدد القناة;;يشفر البيانات|عكس التضمين.|20
p-modulation|match|m|صل تقنية تعدد الإرسال بأساس الفصل.|FDM=التردد;;TDM=الزمن;;CDM=الشفرة;;SDM=المكان|تكليف الشريحة 20 (حل إضافي).|20
p-modulation|wrong|m|صحح المصطلح: «Multiplexing — تغيير خاصية في الموجة الحاملة لتحمل البيانات».|Modulation;;التضمين|تعدد الإرسال هو دمج عدة إشارات على وسط واحد.|20
p-spectrum|mcq|e|أي موجات أعلى ترددًا؟|Gamma rays;;Radio waves;;Microwaves;;Infrared|غاما في الطرف الأعلى من الطيف.|22
p-spectrum|tf|e|كلما زاد التردد في الطيف الكهرومغناطيسي قل الطول الموجي.|T|العلاقة عكسية بسرعة ثابتة.|22
p-regulatory|mcq|e|كم إقليمًا تعتمد ITU-R في تخصيص الترددات؟|3;;2;;5;;7|Region 1 وRegion 2 وRegion 3.|26
p-regulatory|match|m|صل إقليم ITU-R بمناطقه.|Region 1=Europe, Africa, and Northern Asia;;Region 2=North and South America;;Region 3=Southern Asia and Australasia|نص الشريحة 26.|26
p-regulatory|mcq|e|ماذا تنظم Regulatory bodies بحسب الشريحة 28؟|الترددات والقدرة القصوى للإرسال;;أسماء الشبكات;;كلمات المرور;;أسعار الأجهزة|Frequencies وPower.|28
p-regulatory|fill|m|الجهة التنظيمية في الولايات المتحدة في الشريحة 27 هي ______.|FCC;;Federal Communications Commission|FCC — Federal Communications Commission (US).|27
p-ism|mcq|e|ماذا يعني ISM؟|Industrial, Scientific, and Medical;;International Signal Mode;;Internal Service Medium;;Integrated Spectrum Management|تعريف الشريحة 30.|30
p-ism|tf|m|كل ترددات ISM مجانية بلا قيود في جميع الدول.|F|كل دولة تحدد المتاح وحدود القدرة.|30
p-ism|scenario|m|تريد تشغيل راوتر مستورد في بلد آخر. ما أول ما تتحقق منه؟|القنوات والقدرة المسموحة لدى الجهة المنظمة المحلية;;لون الجهاز;;طول SSID;;عدد منافذ LAN|القوانين تختلف بين الدول.|28
p-ieee|mcq|e|أي معيار يخص Wireless LANs؟|802.11;;802.3;;802.1;;802.15|جدول الشريحة 31.|31
p-ieee|match|e|صل المعيار بوصفه.|802.3=Ethernet;;802.11=Wireless LANs;;802.15=Wireless PANs;;802.1=Network bridging|جدول IEEE 802 في الشريحة 31.|31
p-ieee|mcq|m|متى قدمت Wi-Fi Alliance برنامج Wi-Fi CERTIFIED؟|2000;;1997;;2003;;2009|الشريحة 32.|32
p-ieee|wrong|m|صحح الجهة: «IEEE — تختبر المنتجات وتشهد بتوافقها».|Wi-Fi Alliance|IEEE تطور المعايير، والتحالف يختبر التوافق.|32
p-ieee|tf|e|Wi-Fi Alliance منظمة ربحية تطور معيار 802.11.|F|هي اتحاد صناعي غير ربحي، والمعيار تطوره IEEE.|32
p-generations|match|m|صل الجيل بمعياره.|Wi-Fi 4=802.11n;;Wi-Fi 5=802.11ac;;Wi-Fi 6=802.11ax;;Wi-Fi 7=802.11be|جدول الشريحة 33.|33
p-generations|mcq|m|أي جيل يعمل على 5 GHz فقط بحسب الجدول؟|Wi-Fi 5;;Wi-Fi 4;;Wi-Fi 6;;Wi-Fi 7|802.11ac يعمل على 5 GHz.|33
p-generations|calc|m|كم مرة يزيد الحد الأقصى لـ 802.11ac ‏(6933) عن 802.11n ‏(600) تقريبًا؟|11.56~0.1~×|6933 / 600 ≈ 11.56.|33
p-generations|mcq|e|ما أقصى معدل لـ 802.11b في الجدول؟|11 Mbit/s;;54 Mbit/s;;2 Mbit/s;;600 Mbit/s|1 to 11.|33
p-generations|scenario|m|تحتاج إلى جهاز يعمل على 6 GHz. أي خيار مناسب بحسب الجدول؟|Wi-Fi 6E;;Wi-Fi 5;;Wi-Fi 4;;802.11g|6E هو 802.11ax على 6 GHz.|33
`
