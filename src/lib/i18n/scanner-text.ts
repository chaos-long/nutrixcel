/**
 * Canonical Vietnamese -> English translations for packaged food label scanning,
 * additive rules, traffic-light nutrition badges, sample labels, and barcode decoding.
 * Every key in docs/plans/locale-scanner.json is mapped as a literal pair.
 */
export const SCANNER_TEXT: Record<string, string> = {
  // All 18 entries from docs/plans/locale-scanner.json
  "Chất điều vị gốc Purin (Kích phát cơn Gout cấp)":
    "Purine-based flavor enhancers (Can trigger acute gout flares)",
  "Các phụ gia muối natri (bột ngọt E621, chất bảo quản E211/E250, bột nở E500) âm thầm cộng dồn tổng lượng natri dù sản phẩm không có vị mặn gắt.":
    "Sodium-based additives (MSG E621, preservatives E211/E250, baking soda E500) quietly add to total sodium even when a product does not taste strongly salty.",
  "Disodium guanylate (E627) và Disodium inosinate (E631) là dẫn xuất ribonucleotide chuyển hóa trực tiếp thành axit uric trong cơ thể, dễ gây bùng phát cơn đau gout cấp.":
    "Disodium guanylate (E627) and disodium inosinate (E631) are ribonucleotide derivatives that metabolize directly into uric acid and can trigger acute gout flares.",
  "Dầu cọ chứa ~50% chất béo bão hòa, còn dầu hydro hóa một phần / bột kem béo thực vật chứa trans fat làm tăng mạnh LDL-Cholesterol và mỡ gan.":
    "Palm oil contains ~50% saturated fat, while partially hydrogenated oils and non-dairy creamers contain trans fat that strongly raise LDL cholesterol and liver fat.",
  "Dầu cọ tinh luyện, Shortening hoặc Chất béo chuyển hóa":
    "Refined palm oil, shortening, or trans fat",
  "Kiểm tra dòng Natri (Sodium) trong bảng dinh dưỡng; tránh sản phẩm vượt 600 mg Natri/100g.":
    "Check the Sodium line on the nutrition facts table; avoid products exceeding 600 mg sodium/100 g.",
  "Kiểm tra kỹ sản phẩm giảm muối: tránh loại dùng Kali Clorua (E508).":
    "Check reduced-sodium products carefully: avoid those using potassium chloride (E508).",
  "Maltodextrin thậm chí có chỉ số đường huyết (GI ~85–105) cao hơn cả đường trắng, còn HFCS/fructose tự do kích hoạt tổng hợp mỡ gan rất mạnh.":
    "Maltodextrin has an even higher glycemic index (GI ~85–105) than table sugar, while HFCS and free fructose strongly stimulate liver fat synthesis.",
  "Muối Kali Clorua thay thế (Nguy cơ tăng Kali máu)":
    "Potassium chloride salt substitute (Hyperkalemia risk)",
  "Nhiều sản phẩm ghi 'giảm muối / ít natri' thay muối ăn bằng Kali Clorua (E508), gây tăng Kali máu nguy hiểm cho người suy thận mạn hoặc đang dùng thuốc huyết áp ACEi/ARB.":
    "Many 'reduced-salt / low-sodium' products replace table salt with potassium chloride (E508), risking dangerous hyperkalemia for people with CKD or taking ACEi/ARB medications.",
  "Phụ gia Phốt-pho vô cơ (Cực độc với Suy thận mạn)":
    "Inorganic phosphate additives (High risk in CKD)",
  "Phụ gia chứa Natri & Nitrit bảo quản":
    "Sodium-containing additives & nitrite preservatives",
  "Phụ gia phốt-pho vô cơ (chất ổn định/giữ nước trong xúc xích, mì gói, nước ngọt) được ruột hấp thu tới 90–100%, làm tăng phốt-pho máu nhanh và thúc đẩy vôi hóa mạch máu ở người suy thận.":
    "Inorganic phosphate additives (stabilizers/humectants in sausages, instant noodles, sodas) are 90–100% absorbed, rapidly raising blood phosphorus and promoting vascular calcification in kidney disease.",
  "Tránh các gói gia vị mì ăn liền, snack và hạt nêm công nghiệp chứa mã 627, 631, 635 hoặc chiết xuất nấm men.":
    "Avoid instant noodle seasoning packets, snacks, and commercial bouillons containing codes 627, 631, 635, or yeast extract.",
  "Tránh mua sản phẩm đóng gói có mã E338–E341 hoặc E450–E452 / INS 451–452.":
    "Avoid packaged products listing codes E338–E341 or E450–E452 / INS 451–452.",
  "Đường bổ sung ẩn dưới tên hóa học (Tăng đường huyết nhanh)":
    "Hidden added sugars under chemical names (Rapid blood sugar spike)",
  "Đừng chỉ nhìn dòng 'ít đường' ở mặt trước bao bì — hãy tránh sản phẩm chứa siro bắp, maltodextrin, dextrose hoặc sucrose.":
    "Do not rely only on front-of-pack 'low sugar' claims — avoid products listing corn syrup, maltodextrin, dextrose, or sucrose.",
  "Ưu tiên sản phẩm dùng dầu ô-liu, dầu hướng dương hoặc không chứa shortening / bột kem béo.":
    "Choose products made with olive oil or sunflower oil and free from shortening or non-dairy creamer.",

  // Additive code labels
  "Đường ẩn (HFCS / Maltodextrin)": "Hidden sugar (HFCS / Maltodextrin)",
  "E621 / E250 / E211 (Natri ẩn)": "E621 / E250 / E211 (Hidden sodium)",
  "Chất béo bão hòa / Trans fat ẩn": "Hidden saturated / trans fat",

  // Traffic light nutrition metrics
  "Natri / 100g": "Sodium / 100g",
  "Đường / 100g": "Sugar / 100g",
  "Mỡ bão hòa / 100g": "Sat. fat / 100g",
  "Natri ở mức cao theo ngưỡng tham khảo (≥ 600 mg/100 g)":
    "High sodium per reference threshold (≥ 600 mg/100 g)",
  "Mức trung bình": "Medium level",
  "Ít natri": "Low sodium",
  "Đường ở mức cao theo ngưỡng tham khảo (≥ 15 g/100 g)":
    "High sugar per reference threshold (≥ 15 g/100 g)",
  "Ít đường": "Low sugar",
  "Chất béo bão hòa ở mức cao theo ngưỡng tham khảo (≥ 5 g/100 g)":
    "High saturated fat per reference threshold (≥ 5 g/100 g)",
  "Ít mỡ bão hòa": "Low saturated fat",

  // Label audit static verdicts & defaults
  "Sản phẩm đóng gói": "Packaged product",
  "Chưa tìm thấy cảnh báo trong phần nhãn đã đọc":
    "No warnings found in the scanned label",
  "Kết quả chỉ dựa trên thành phần đã nhập và hồ sơ đang chọn. Hãy đối chiếu nhãn gốc, kể cả cảnh báo về dị ứng.":
    "Results are based only on the entered ingredients and selected profile. Always check the original label, including allergen warnings.",
  "Chưa đủ dữ liệu để đối chiếu": "Not enough data to evaluate",
  "Cần danh sách thành phần trên bao bì. Thông tin về các chất không có trong sản phẩm chưa đủ để kiểm tra.":
    "An ingredient list from the package is required. Claims about what is absent are not enough to evaluate.",
  "Hãy chọn ít nhất một bệnh nền, thuốc hoặc dị ứng cần kiểm tra.":
    "Select at least one condition, medication, or allergy to screen against.",
  "Kiểm tra các thành phần được đánh dấu trên nhãn gốc. Nếu chưa rõ, hãy trao đổi với chuyên gia y tế trước khi dùng.":
    "Check the flagged ingredients on the original label. If unsure, consult a healthcare professional before consuming.",
  "Xem lại thành phần được đánh dấu và các chỉ số dinh dưỡng trên 100 g.":
    "Review the flagged ingredients and nutrition values per 100 g.",

  // Sample Vietnamese packaged labels (display names & categories)
  "Mì ăn liền vị tôm chua cay (gói 75g)":
    "Hot & sour shrimp instant noodles (75g pack)",
  "Thực phẩm ăn liền": "Instant foods",
  "Xúc xích tiệt trùng ăn liền (gói 4 cây)":
    "Ready-to-eat sterilized pork sausages (4-pack)",
  "Thịt chế biến sẵn": "Processed meats",
  "Sữa chua uống hương cam có đường":
    "Sweetened orange-flavored yogurt drink",
  "Đồ uống đóng chai": "Bottled beverages",
  "Nước ép bưởi đóng hộp 100%": "100% boxed grapefruit juice",
  "Nước ép trái cây": "Fruit juices",
  "Yến mạch cán dẹt nguyên hạt 100%": "100% whole-grain rolled oats",
  "Ngũ cốc nguyên cám": "Whole grains",

  // Barcode decoding & GTIN validation exact messages
  "Không thể đọc ảnh mã vạch. Vui lòng chọn ảnh khác.":
    "Could not load the barcode image. Please choose another image.",
  "Trình duyệt không hỗ trợ xử lý ảnh cục bộ.":
    "Your browser does not support local image processing.",
  "Định dạng mã vạch không được hỗ trợ. Chỉ hỗ trợ EAN-8, EAN-13, UPC-A và UPC-E.":
    "Unsupported barcode format. Only EAN-8, EAN-13, UPC-A, and UPC-E are supported.",
  "Không đọc được mã vạch rõ nét trong ảnh. Hãy chụp lại gần hơn, đủ sáng hoặc nhập số mã vạch thủ công bên dưới.":
    "No clear barcode could be read from the image. Try a closer, well-lit photo or enter the barcode digits manually below.",
  "Không thể giải mã mã vạch từ ảnh. Hãy thử lại hoặc nhập thủ công.":
    "Could not decode a barcode from the image. Please try again or enter it manually.",
  "Mã vạch đọc được chứa ký tự không phải chữ số.":
    "The decoded barcode contains non-digit characters.",
  "Mã UPC-E không đúng định dạng 8 chữ số hợp lệ.":
    "Invalid 8-digit UPC-E barcode format.",
  "Mã vạch UPC-E sai chữ số kiểm tra. Hãy chụp lại rõ hơn hoặc nhập thủ công.":
    "Invalid UPC-E check digit. Please take a clearer photo or enter it manually.",
  "Mã vạch đọc được sai chữ số kiểm tra. Hãy chụp lại rõ hơn hoặc nhập thủ công.":
    "Invalid barcode check digit. Please take a clearer photo or enter it manually.",
  "Mã vạch chỉ được gồm chữ số.": "Barcode must contain digits only.",
  "Mã vạch 8 chữ số sai chữ số kiểm tra. Hãy kiểm tra lại mã trên bao bì.":
    "Invalid 8-digit barcode check digit. Please check the digits on the package.",
  "Chỉ hỗ trợ mã vạch chuẩn EAN-8, EAN-13, UPC-A hoặc UPC-E.":
    "Only standard EAN-8, EAN-13, UPC-A, or UPC-E barcodes are supported.",
  "Chọn ảnh mã vạch JPEG, PNG hoặc WebP hợp lệ, tối đa 10 MiB.":
    "Choose a valid JPEG, PNG, or WebP barcode image up to 10 MiB.",
  "Kích thước ảnh mã vạch không hợp lệ hoặc quá lớn để giải mã trên thiết bị.":
    "Barcode image dimensions are invalid or too large to decode on this device.",

  // Client API & storage error messages
  "Không kiểm tra được trạng thái AI.": "Could not check AI status.",
  "Bản tĩnh chỉ hỗ trợ xử lý trên thiết bị.":
    "The static build supports on-device processing only.",
  "Không thể kết nối. Kiểm tra đường truyền rồi thử lại.":
    "Could not connect. Check your internet connection and try again.",
  "Không thể xử lý yêu cầu.": "Could not process the request.",
  "Cần xác nhận trước khi gửi.": "Confirmation is required before sending.",
  "Dữ liệu món ăn chưa đủ để kiểm tra.":
    "Not enough dish data to evaluate.",
  "Không đọc được nhãn. Bạn có thể dán thành phần trực tiếp.":
    "Could not read the label. You can paste the ingredients directly.",
  "OpenRouter (chuyển tiếp tới nhà cung cấp mô hình)":
    "OpenRouter (relays to the model provider)",
  "Không thể truy cập bộ nhớ trình duyệt. Hồ sơ hiện chỉ dùng trong thẻ này.":
    "Cannot access browser storage. Your profile is currently kept in this tab only.",
  "Không thể lưu thay đổi. Hãy kiểm tra dữ liệu, dung lượng và quyền lưu của trình duyệt.":
    "Could not save changes. Check your data, storage quota, and browser storage permissions.",
  "Đã xóa dữ liệu trong bộ nhớ tạm nhưng có thể còn bản lưu trên thiết bị. Hãy kiểm tra quyền lưu và thử xóa lại.":
    "In-memory data was cleared, but a copy may remain on this device. Check storage permissions and try erasing again.",
  "Không thể đọc hồ sơ đã lưu. NutriXcel đang dùng hồ sơ trống trong thẻ này.":
    "Could not read the saved profile. NutriXcel is using an empty profile in this tab.",
  "Không thể xóa bộ nhớ đệm của phiên cũ.":
    "Could not clear the previous session cache.",
  "Không thể xóa hồ sơ cũ. Hãy kiểm tra quyền lưu và thử lại.":
    "Could not delete the legacy profile. Check storage permissions and try again.",
  "Không thể tắt lưu. Hãy kiểm tra quyền lưu và thử lại.":
    "Could not turn off device storage. Check storage permissions and try again.",
};
