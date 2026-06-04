/**
 * projections.js
 * Reference data for all supported X-ray projections.
 * Used for scoring, feedback, and UI display.
 */

export const PROJECTIONS = [
  // ── CHEST ──────────────────────────────────────────────────────────────────
  {
    id: 'chest_pa',
    bodyPart: 'Chest',
    bodyPartVN: 'Ngực',
    view: 'PA',
    nameVN: 'Ngực PA',
    patientPosition: 'Đứng thẳng, ngực áp vào bucky, tay đặt sau hông',
    centralRay: 'Ngang, vuông góc phim, vào T7 (đốt sống ngực 7)',
    optimalKvp: { min: 110, max: 125, ideal: 120 },
    optimalMas: { min: 3, max: 8, ideal: 5 },
    optimalSid: 180,
    gridRequired: true,
    collimation: 'Toàn trường phổi, bao gồm cả 2 góc costophrenic',
    anatomy: ['Phổi 2 bên', 'Tim', 'Xương sườn', 'Cột sống ngực', 'Cơ hoành'],
    phantomType: 'chest',
    tubePosition: 'behind',
    commonErrors: [
      { param: 'kvp', condition: 'too_low', threshold: 100, message: 'kVp quá thấp — ảnh quá trắng (overexposed), không thấy nhu mô phổi' },
      { param: 'kvp', condition: 'too_high', threshold: 130, message: 'kVp quá cao — ảnh quá đen, mất chi tiết xương sườn và cột sống' },
      { param: 'mas', condition: 'too_low', threshold: 2, message: 'mAs quá thấp — ảnh nhiều hạt (grainy), noise cao, khó đọc' },
      { param: 'mas', condition: 'too_high', threshold: 15, message: 'mAs quá cao — liều bức xạ không cần thiết, ảnh quá tối' },
      { param: 'sid', condition: 'wrong', expected: 180, message: 'SID sai — nên dùng 180cm để giảm phóng đại tim (magnification)' },
      { param: 'grid', condition: 'missing', message: 'Cần dùng grid — ngực dày tạo nhiều tia tán xạ, giảm chất lượng ảnh' },
    ],
  },
  {
    id: 'chest_ap',
    bodyPart: 'Chest',
    bodyPartVN: 'Ngực',
    view: 'AP',
    nameVN: 'Ngực AP',
    patientPosition: 'Nằm ngửa hoặc ngồi, lưng áp vào bucky',
    centralRay: 'Ngang, vuông góc phim, vào T7',
    optimalKvp: { min: 100, max: 120, ideal: 110 },
    optimalMas: { min: 5, max: 12, ideal: 8 },
    optimalSid: 115,
    gridRequired: true,
    collimation: 'Toàn trường phổi',
    anatomy: ['Phổi 2 bên', 'Tim', 'Xương sườn', 'Cột sống ngực'],
    phantomType: 'chest',
    tubePosition: 'front',
    commonErrors: [
      { param: 'kvp', condition: 'too_low', threshold: 90, message: 'kVp quá thấp — contrast quá cao, mất chi tiết phổi' },
      { param: 'kvp', condition: 'too_high', threshold: 125, message: 'kVp quá cao — mất contrast xương, ảnh quá đen' },
      { param: 'mas', condition: 'too_low', threshold: 3, message: 'mAs quá thấp — ảnh nhiễu, không đủ chi tiết' },
      { param: 'mas', condition: 'too_high', threshold: 20, message: 'mAs quá cao — liều dư thừa, ảnh quá tối' },
      { param: 'sid', condition: 'wrong', expected: 115, message: 'SID sai — AP ngực nên dùng 115cm' },
      { param: 'grid', condition: 'missing', message: 'Cần grid cho AP ngực để giảm scatter' },
    ],
  },
  {
    id: 'chest_lateral',
    bodyPart: 'Chest',
    bodyPartVN: 'Ngực',
    view: 'Lateral',
    nameVN: 'Ngực Lateral',
    patientPosition: 'Đứng thẳng nghiêng, tay giơ cao, bên trái áp bucky',
    centralRay: 'Ngang, vuông góc phim, vào T7',
    optimalKvp: { min: 120, max: 135, ideal: 125 },
    optimalMas: { min: 8, max: 20, ideal: 12 },
    optimalSid: 180,
    gridRequired: true,
    collimation: 'Trường phổi từ trước ra sau',
    anatomy: ['Phổi', 'Xương sườn', 'Cột sống ngực', 'Cơ hoành', 'Tim'],
    phantomType: 'chest',
    tubePosition: 'side',
    commonErrors: [
      { param: 'kvp', condition: 'too_low', threshold: 110, message: 'kVp quá thấp cho lateral ngực — bề dày lớn hơn PA' },
      { param: 'kvp', condition: 'too_high', threshold: 145, message: 'kVp quá cao — mất chi tiết xương sườn' },
      { param: 'mas', condition: 'too_low', threshold: 5, message: 'mAs quá thấp — lateral ngực cần mAs cao hơn PA' },
      { param: 'mas', condition: 'too_high', threshold: 32, message: 'mAs quá cao — liều dư thừa' },
      { param: 'sid', condition: 'wrong', expected: 180, message: 'SID sai — dùng 180cm cho lateral ngực' },
      { param: 'grid', condition: 'missing', message: 'Cần grid cho lateral ngực' },
    ],
  },

  // ── LUMBAR SPINE ───────────────────────────────────────────────────────────
  {
    id: 'lumbar_ap',
    bodyPart: 'Lumbar Spine',
    bodyPartVN: 'Cột sống thắt lưng',
    view: 'AP',
    nameVN: 'Cột sống thắt lưng AP',
    patientPosition: 'Nằm ngửa, gối co, lưng áp bàn',
    centralRay: 'Thẳng đứng, vuông góc phim, vào rốn (L3-L4)',
    optimalKvp: { min: 75, max: 90, ideal: 80 },
    optimalMas: { min: 25, max: 60, ideal: 40 },
    optimalSid: 100,
    gridRequired: true,
    collimation: 'Từ T12 đến S1, giới hạn 2 bên theo bề ngang thân',
    anatomy: ['Đốt sống thắt lưng L1-L5', 'Đĩa đệm', 'Xương cùng', 'Xương chậu trên'],
    phantomType: 'bone',
    tubePosition: 'front',
    commonErrors: [
      { param: 'kvp', condition: 'too_low', threshold: 65, message: 'kVp quá thấp — ảnh quá trắng, không thấy đốt sống' },
      { param: 'kvp', condition: 'too_high', threshold: 100, message: 'kVp quá cao — mất chi tiết xương sống' },
      { param: 'mas', condition: 'too_low', threshold: 15, message: 'mAs quá thấp — ảnh nhiễu, xương sống không rõ' },
      { param: 'mas', condition: 'too_high', threshold: 80, message: 'mAs quá cao — liều cao không cần thiết' },
      { param: 'sid', condition: 'wrong', expected: 100, message: 'SID sai — dùng 100cm cho cột sống thắt lưng' },
      { param: 'grid', condition: 'missing', message: 'Cần grid — cột sống thắt lưng tạo nhiều scatter' },
    ],
  },
  {
    id: 'lumbar_lateral',
    bodyPart: 'Lumbar Spine',
    bodyPartVN: 'Cột sống thắt lưng',
    view: 'Lateral',
    nameVN: 'Cột sống thắt lưng Lateral',
    patientPosition: 'Nằm nghiêng, cột sống song song với bàn, gối co',
    centralRay: 'Ngang, vuông góc phim, vào L3',
    optimalKvp: { min: 85, max: 100, ideal: 90 },
    optimalMas: { min: 40, max: 100, ideal: 60 },
    optimalSid: 100,
    gridRequired: true,
    collimation: 'Từ T12 đến S1',
    anatomy: ['Đốt sống L1-L5', 'Đĩa đệm', 'Mấu gai', 'Lỗ ghép'],
    phantomType: 'bone',
    tubePosition: 'side',
    commonErrors: [
      { param: 'kvp', condition: 'too_low', threshold: 75, message: 'kVp quá thấp cho lateral — bề dày lớn hơn AP' },
      { param: 'kvp', condition: 'too_high', threshold: 110, message: 'kVp quá cao — mất contrast đĩa đệm' },
      { param: 'mas', condition: 'too_low', threshold: 25, message: 'mAs quá thấp — lateral thắt lưng cần mAs cao' },
      { param: 'mas', condition: 'too_high', threshold: 120, message: 'mAs quá cao — không cần thiết' },
      { param: 'sid', condition: 'wrong', expected: 100, message: 'SID sai — dùng 100cm' },
      { param: 'grid', condition: 'missing', message: 'Cần grid cho lateral thắt lưng' },
    ],
  },

  // ── CERVICAL SPINE ─────────────────────────────────────────────────────────
  {
    id: 'cervical_ap',
    bodyPart: 'Cervical Spine',
    bodyPartVN: 'Cột sống cổ',
    view: 'AP',
    nameVN: 'Cột sống cổ AP',
    patientPosition: 'Đứng thẳng hoặc nằm ngửa, cằm giơ lên',
    centralRay: 'Hướng lên 15-20°, vào C4',
    optimalKvp: { min: 65, max: 80, ideal: 70 },
    optimalMas: { min: 10, max: 25, ideal: 16 },
    optimalSid: 115,
    gridRequired: false,
    collimation: 'Từ C1 đến T1, giới hạn ngang',
    anatomy: ['Đốt sống cổ C1-C7', 'Mấu gai', 'Khớp đốt sống'],
    phantomType: 'bone',
    tubePosition: 'front',
    commonErrors: [
      { param: 'kvp', condition: 'too_low', threshold: 55, message: 'kVp quá thấp — ảnh quá trắng, xương không rõ' },
      { param: 'kvp', condition: 'too_high', threshold: 90, message: 'kVp quá cao — mất chi tiết xương nhỏ' },
      { param: 'mas', condition: 'too_low', threshold: 5, message: 'mAs quá thấp — ảnh nhiễu' },
      { param: 'mas', condition: 'too_high', threshold: 40, message: 'mAs quá cao — liều không cần thiết' },
      { param: 'sid', condition: 'wrong', expected: 115, message: 'SID sai — dùng 115cm' },
      { param: 'grid', condition: 'using_unnecessarily', message: 'Không cần grid cho cột sống cổ — bề dày nhỏ' },
    ],
  },
  {
    id: 'cervical_lateral',
    bodyPart: 'Cervical Spine',
    bodyPartVN: 'Cột sống cổ',
    view: 'Lateral',
    nameVN: 'Cột sống cổ Lateral',
    patientPosition: 'Đứng nghiêng, vai thả xuống, đầu thẳng',
    centralRay: 'Ngang, vuông góc phim, vào C4',
    optimalKvp: { min: 70, max: 85, ideal: 75 },
    optimalMas: { min: 8, max: 20, ideal: 12 },
    optimalSid: 150,
    gridRequired: false,
    collimation: 'Từ C1 đến T1',
    anatomy: ['Đốt sống cổ', 'Đĩa đệm cổ', 'Khớp', 'Các mấu'],
    phantomType: 'bone',
    tubePosition: 'side',
    commonErrors: [
      { param: 'kvp', condition: 'too_low', threshold: 60, message: 'kVp quá thấp cho lateral cổ' },
      { param: 'kvp', condition: 'too_high', threshold: 95, message: 'kVp quá cao — mất chi tiết nhỏ' },
      { param: 'mas', condition: 'too_low', threshold: 4, message: 'mAs quá thấp — ảnh nhiễu' },
      { param: 'mas', condition: 'too_high', threshold: 32, message: 'mAs quá cao' },
      { param: 'sid', condition: 'wrong', expected: 150, message: 'SID sai — dùng 150cm để giảm phóng đại' },
      { param: 'grid', condition: 'using_unnecessarily', message: 'Không cần grid cho cột sống cổ lateral' },
    ],
  },

  // ── KNEE ───────────────────────────────────────────────────────────────────
  {
    id: 'knee_ap',
    bodyPart: 'Knee',
    bodyPartVN: 'Gối',
    view: 'AP',
    nameVN: 'Gối AP',
    patientPosition: 'Nằm ngửa, chân duỗi thẳng, bánh chè hướng lên',
    centralRay: 'Thẳng đứng hoặc hướng xuống 5°, vào khớp gối',
    optimalKvp: { min: 55, max: 70, ideal: 62 },
    optimalMas: { min: 5, max: 15, ideal: 8 },
    optimalSid: 100,
    gridRequired: false,
    collimation: 'Toàn khớp gối, bao gồm đầu dưới xương đùi và đầu trên xương chày',
    anatomy: ['Xương đùi', 'Xương bánh chè', 'Xương chày', 'Xương mác', 'Khoang khớp'],
    phantomType: 'bone',
    tubePosition: 'front',
    commonErrors: [
      { param: 'kvp', condition: 'too_low', threshold: 48, message: 'kVp quá thấp — ảnh cứng, contrast xương quá cao' },
      { param: 'kvp', condition: 'too_high', threshold: 80, message: 'kVp quá cao — mất chi tiết cấu trúc xương' },
      { param: 'mas', condition: 'too_low', threshold: 3, message: 'mAs quá thấp — ảnh hạt, không rõ' },
      { param: 'mas', condition: 'too_high', threshold: 25, message: 'mAs quá cao — liều dư' },
      { param: 'sid', condition: 'wrong', expected: 100, message: 'SID sai — dùng 100cm' },
      { param: 'grid', condition: 'using_unnecessarily', message: 'Không cần grid cho gối — scatter ít' },
    ],
  },
  {
    id: 'knee_lateral',
    bodyPart: 'Knee',
    bodyPartVN: 'Gối',
    view: 'Lateral',
    nameVN: 'Gối Lateral',
    patientPosition: 'Nằm nghiêng, gối gấp 20-30°, mặt trong áp phim',
    centralRay: 'Ngang, vuông góc phim, vào khe khớp gối',
    optimalKvp: { min: 55, max: 70, ideal: 62 },
    optimalMas: { min: 5, max: 15, ideal: 8 },
    optimalSid: 100,
    gridRequired: false,
    collimation: 'Toàn khớp gối',
    anatomy: ['Xương đùi', 'Xương bánh chè', 'Xương chày', 'Lồi cầu đùi'],
    phantomType: 'bone',
    tubePosition: 'side',
    commonErrors: [
      { param: 'kvp', condition: 'too_low', threshold: 48, message: 'kVp quá thấp' },
      { param: 'kvp', condition: 'too_high', threshold: 80, message: 'kVp quá cao — mất chi tiết' },
      { param: 'mas', condition: 'too_low', threshold: 3, message: 'mAs quá thấp' },
      { param: 'mas', condition: 'too_high', threshold: 25, message: 'mAs quá cao' },
      { param: 'sid', condition: 'wrong', expected: 100, message: 'SID sai — dùng 100cm' },
      { param: 'grid', condition: 'using_unnecessarily', message: 'Không cần grid cho gối lateral' },
    ],
  },

  // ── HAND ───────────────────────────────────────────────────────────────────
  {
    id: 'hand_pa',
    bodyPart: 'Hand',
    bodyPartVN: 'Bàn tay',
    view: 'PA',
    nameVN: 'Bàn tay PA',
    patientPosition: 'Bàn tay úp xuống, ngón tay duỗi thẳng, đặt trên phim',
    centralRay: 'Thẳng đứng, vuông góc phim, vào xương bàn tay 3 (khớp MCP)',
    optimalKvp: { min: 48, max: 58, ideal: 52 },
    optimalMas: { min: 2, max: 6, ideal: 3 },
    optimalSid: 100,
    gridRequired: false,
    collimation: 'Toàn bàn tay và cổ tay',
    anatomy: ['5 xương bàn tay', 'Đốt ngón tay', 'Xương cổ tay', 'Khớp'],
    phantomType: 'bone',
    tubePosition: 'front',
    commonErrors: [
      { param: 'kvp', condition: 'too_low', threshold: 42, message: 'kVp quá thấp — ảnh rất trắng, mất chi tiết mô mềm' },
      { param: 'kvp', condition: 'too_high', threshold: 65, message: 'kVp quá cao — mất contrast xương nhỏ' },
      { param: 'mas', condition: 'too_low', threshold: 1, message: 'mAs quá thấp — ảnh nhiễu, khó đọc' },
      { param: 'mas', condition: 'too_high', threshold: 10, message: 'mAs quá cao — liều dư cho bàn tay nhỏ' },
      { param: 'sid', condition: 'wrong', expected: 100, message: 'SID sai — dùng 100cm' },
      { param: 'grid', condition: 'using_unnecessarily', message: 'Không cần grid cho bàn tay' },
    ],
  },
  {
    id: 'hand_oblique',
    bodyPart: 'Hand',
    bodyPartVN: 'Bàn tay',
    view: 'Oblique',
    nameVN: 'Bàn tay Oblique',
    patientPosition: 'Bàn tay nghiêng 45°, ngón tay hơi co nhẹ',
    centralRay: 'Thẳng đứng, vuông góc phim, vào xương bàn tay 3',
    optimalKvp: { min: 48, max: 58, ideal: 52 },
    optimalMas: { min: 2, max: 6, ideal: 3 },
    optimalSid: 100,
    gridRequired: false,
    collimation: 'Toàn bàn tay',
    anatomy: ['Xương bàn tay', 'Đốt ngón', 'Cổ tay', 'Khớp liên đốt'],
    phantomType: 'bone',
    tubePosition: 'front',
    commonErrors: [
      { param: 'kvp', condition: 'too_low', threshold: 42, message: 'kVp quá thấp' },
      { param: 'kvp', condition: 'too_high', threshold: 65, message: 'kVp quá cao' },
      { param: 'mas', condition: 'too_low', threshold: 1, message: 'mAs quá thấp' },
      { param: 'mas', condition: 'too_high', threshold: 10, message: 'mAs quá cao' },
      { param: 'sid', condition: 'wrong', expected: 100, message: 'SID sai' },
      { param: 'grid', condition: 'using_unnecessarily', message: 'Không cần grid cho bàn tay' },
    ],
  },

  // ── FOOT ───────────────────────────────────────────────────────────────────
  {
    id: 'foot_ap',
    bodyPart: 'Foot',
    bodyPartVN: 'Bàn chân',
    view: 'AP',
    nameVN: 'Bàn chân AP',
    patientPosition: 'Ngồi hoặc nằm ngửa, lòng bàn chân đặt trên phim',
    centralRay: 'Hướng về phía gót chân 10°, vào xương bàn chân 3',
    optimalKvp: { min: 55, max: 65, ideal: 58 },
    optimalMas: { min: 3, max: 8, ideal: 5 },
    optimalSid: 100,
    gridRequired: false,
    collimation: 'Toàn bàn chân',
    anatomy: ['5 xương bàn chân', 'Đốt ngón chân', 'Xương cổ chân'],
    phantomType: 'bone',
    tubePosition: 'front',
    commonErrors: [
      { param: 'kvp', condition: 'too_low', threshold: 48, message: 'kVp quá thấp — ảnh quá trắng' },
      { param: 'kvp', condition: 'too_high', threshold: 75, message: 'kVp quá cao — mất detail' },
      { param: 'mas', condition: 'too_low', threshold: 2, message: 'mAs quá thấp' },
      { param: 'mas', condition: 'too_high', threshold: 15, message: 'mAs quá cao' },
      { param: 'sid', condition: 'wrong', expected: 100, message: 'SID sai' },
      { param: 'grid', condition: 'using_unnecessarily', message: 'Không cần grid cho bàn chân' },
    ],
  },
  {
    id: 'foot_oblique',
    bodyPart: 'Foot',
    bodyPartVN: 'Bàn chân',
    view: 'Oblique',
    nameVN: 'Bàn chân Oblique',
    patientPosition: 'Bàn chân nghiêng 30-45° vào trong, lòng bàn chân áp phim',
    centralRay: 'Thẳng đứng, vào xương bàn chân 3',
    optimalKvp: { min: 55, max: 65, ideal: 58 },
    optimalMas: { min: 3, max: 8, ideal: 5 },
    optimalSid: 100,
    gridRequired: false,
    collimation: 'Toàn bàn chân',
    anatomy: ['Xương bàn chân', 'Xương sên', 'Xương gót', 'Khớp'],
    phantomType: 'bone',
    tubePosition: 'front',
    commonErrors: [
      { param: 'kvp', condition: 'too_low', threshold: 48, message: 'kVp quá thấp' },
      { param: 'kvp', condition: 'too_high', threshold: 75, message: 'kVp quá cao' },
      { param: 'mas', condition: 'too_low', threshold: 2, message: 'mAs quá thấp' },
      { param: 'mas', condition: 'too_high', threshold: 15, message: 'mAs quá cao' },
      { param: 'sid', condition: 'wrong', expected: 100, message: 'SID sai' },
      { param: 'grid', condition: 'using_unnecessarily', message: 'Không cần grid cho bàn chân' },
    ],
  },

  // ── PELVIS ─────────────────────────────────────────────────────────────────
  {
    id: 'pelvis_ap',
    bodyPart: 'Pelvis',
    bodyPartVN: 'Xương chậu',
    view: 'AP',
    nameVN: 'Xương chậu AP',
    patientPosition: 'Nằm ngửa, chân duỗi thẳng, xoay vào trong 15°',
    centralRay: 'Thẳng đứng, vuông góc phim, vào điểm giữa ASIS và xương mu',
    optimalKvp: { min: 75, max: 90, ideal: 80 },
    optimalMas: { min: 20, max: 50, ideal: 32 },
    optimalSid: 100,
    gridRequired: true,
    collimation: 'Toàn xương chậu, bao gồm 2 khớp háng',
    anatomy: ['Xương chậu', '2 khớp háng', 'Đầu trên xương đùi', 'Xương cùng', 'Xương mu'],
    phantomType: 'bone',
    tubePosition: 'front',
    commonErrors: [
      { param: 'kvp', condition: 'too_low', threshold: 65, message: 'kVp quá thấp — ảnh trắng, không thấy cấu trúc' },
      { param: 'kvp', condition: 'too_high', threshold: 100, message: 'kVp quá cao — mất chi tiết xương' },
      { param: 'mas', condition: 'too_low', threshold: 12, message: 'mAs quá thấp — ảnh nhiễu, xương chậu không rõ' },
      { param: 'mas', condition: 'too_high', threshold: 80, message: 'mAs quá cao — liều cao đặc biệt quan trọng với xương chậu' },
      { param: 'sid', condition: 'wrong', expected: 100, message: 'SID sai — dùng 100cm' },
      { param: 'grid', condition: 'missing', message: 'Cần grid — xương chậu dày, tạo nhiều scatter' },
    ],
  },

  // ── ABDOMEN ────────────────────────────────────────────────────────────────
  {
    id: 'abdomen_ap',
    bodyPart: 'Abdomen',
    bodyPartVN: 'Bụng',
    view: 'AP Supine',
    nameVN: 'Bụng AP nằm ngửa',
    patientPosition: 'Nằm ngửa, tay dọc theo thân, thở ra và nín thở',
    centralRay: 'Thẳng đứng, vuông góc phim, vào rốn (L3)',
    optimalKvp: { min: 75, max: 85, ideal: 80 },
    optimalMas: { min: 25, max: 60, ideal: 40 },
    optimalSid: 100,
    gridRequired: true,
    collimation: 'Từ cơ hoành đến xương mu',
    anatomy: ['Gan', 'Lách', 'Thận', 'Bóng bàng quang', 'Bờ cơ đái chậu', 'Xương sống thắt lưng'],
    phantomType: 'chest',
    tubePosition: 'front',
    commonErrors: [
      { param: 'kvp', condition: 'too_low', threshold: 65, message: 'kVp quá thấp — bụng dày, cần kVp đủ để xuyên qua' },
      { param: 'kvp', condition: 'too_high', threshold: 95, message: 'kVp quá cao — mất contrast mô mềm bụng' },
      { param: 'mas', condition: 'too_low', threshold: 15, message: 'mAs quá thấp — ảnh nhiễu, không thấy chi tiết mô mềm' },
      { param: 'mas', condition: 'too_high', threshold: 80, message: 'mAs quá cao — liều cao không cần thiết' },
      { param: 'sid', condition: 'wrong', expected: 100, message: 'SID sai — dùng 100cm cho bụng' },
      { param: 'grid', condition: 'missing', message: 'Cần grid — bụng rất dày, tạo nhiều scatter' },
    ],
  },
];

/**
 * Get unique body parts for the sidebar selector.
 */
export const BODY_PARTS = [...new Set(PROJECTIONS.map(p => p.bodyPart))].map(bp => ({
  id: bp,
  nameVN: PROJECTIONS.find(p => p.bodyPart === bp).bodyPartVN,
}));

/**
 * Get projections for a given body part.
 */
export function getProjectionsForBodyPart(bodyPart) {
  return PROJECTIONS.filter(p => p.bodyPart === bodyPart);
}

/**
 * Get a projection by ID.
 */
export function getProjectionById(id) {
  return PROJECTIONS.find(p => p.id === id);
}

/**
 * Score technique parameters for a projection.
 * Returns { total, breakdown, errors }
 */
export function scoreTechnique(projection, { kvp, mas, sid, grid }) {
  const p = projection;
  const breakdown = { kvp: 0, mas: 0, sid: 0, grid: 0 };
  const errors = [];

  // ── kVp scoring (30 pts) ──────────────────────────────────────────────────
  const kvpRange = p.optimalKvp.max - p.optimalKvp.min;
  if (kvp >= p.optimalKvp.min && kvp <= p.optimalKvp.max) {
    breakdown.kvp = 30;
  } else {
    const dist = kvp < p.optimalKvp.min
      ? p.optimalKvp.min - kvp
      : kvp - p.optimalKvp.max;
    const penalty = Math.min(30, Math.round((dist / (kvpRange * 0.5 + 10)) * 30));
    breakdown.kvp = Math.max(0, 30 - penalty);
    // Find matching error message
    const kvpErr = p.commonErrors.find(e =>
      e.param === 'kvp' &&
      ((e.condition === 'too_low' && kvp < p.optimalKvp.min) ||
       (e.condition === 'too_high' && kvp > p.optimalKvp.max))
    );
    if (kvpErr) errors.push(kvpErr.message);
    else errors.push(kvp < p.optimalKvp.min ? 'kVp quá thấp' : 'kVp quá cao');
  }

  // ── mAs scoring (30 pts) ──────────────────────────────────────────────────
  const masRange = p.optimalMas.max - p.optimalMas.min;
  if (mas >= p.optimalMas.min && mas <= p.optimalMas.max) {
    breakdown.mas = 30;
  } else {
    const dist = mas < p.optimalMas.min
      ? p.optimalMas.min - mas
      : mas - p.optimalMas.max;
    const penalty = Math.min(30, Math.round((dist / (masRange * 0.5 + 5)) * 30));
    breakdown.mas = Math.max(0, 30 - penalty);
    const masErr = p.commonErrors.find(e =>
      e.param === 'mas' &&
      ((e.condition === 'too_low' && mas < p.optimalMas.min) ||
       (e.condition === 'too_high' && mas > p.optimalMas.max))
    );
    if (masErr) errors.push(masErr.message);
    else errors.push(mas < p.optimalMas.min ? 'mAs quá thấp' : 'mAs quá cao');
  }

  // ── SID scoring (20 pts) ──────────────────────────────────────────────────
  if (sid === p.optimalSid) {
    breakdown.sid = 20;
  } else {
    breakdown.sid = 0;
    const sidErr = p.commonErrors.find(e => e.param === 'sid' && e.condition === 'wrong');
    if (sidErr) errors.push(sidErr.message);
    else errors.push(`SID sai — nên dùng ${p.optimalSid}cm`);
  }

  // ── Grid scoring (20 pts) ─────────────────────────────────────────────────
  if (grid === p.gridRequired) {
    breakdown.grid = 20;
  } else {
    breakdown.grid = 0;
    const gridErr = p.commonErrors.find(e =>
      e.param === 'grid' &&
      ((e.condition === 'missing' && !grid) ||
       (e.condition === 'using_unnecessarily' && grid))
    );
    if (gridErr) errors.push(gridErr.message);
    else errors.push(grid ? 'Không cần grid cho tư thế này' : 'Cần dùng grid cho tư thế này');
  }

  const total = breakdown.kvp + breakdown.mas + breakdown.sid + breakdown.grid;
  return { total, breakdown, errors };
}
