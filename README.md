# Phuc Portfolio

Portfolio cá nhân của **Phuc Dong Ngoc**, xây dựng bằng HTML, CSS và JavaScript.

Live site: [phuc-portfolio-teal.vercel.app](https://phuc-portfolio-teal.vercel.app)

## Giới thiệu

Trang portfolio này được tạo để giới thiệu hồ sơ, kỹ năng kỹ thuật, dự án nổi bật và thông tin liên hệ của Phuc. Nội dung được bám sát CV, tập trung vào:

- [HUMG Study Guide](https://github.com/dnphuc04/humg-study-guide), đồ án tốt nghiệp hỗ trợ theo dõi kết quả học tập, tính GPA mục tiêu, nhập bảng điểm Excel và lập thời khóa biểu với Java, Spring Boot và MySQL
- NLP chatbot tiếng Việt với Scikit-learn, Pyvi và Streamlit
- AI-assisted product prototype với Next.js, FastAPI, OpenAI Vision và Docker
- Kinh nghiệm IT Support thực tế với Windows, WinPE, phần cứng, mạng cơ bản và hỗ trợ người dùng từ xa

## Công nghệ

Vite đóng gói website. Mirror Cube bạc dùng React để dựng các mảnh 3D lệch kích thước trong trạng thái xáo trộn và Motion để xử lý thao tác kéo, quán tính và nút xoay. Nút Giải khối hỗ trợ Beginner Method theo từng tầng và CFOP với Cross, F2L, OLL và PLL; giao diện hiển thị giai đoạn và tiến độ. CSS hiển thị khối Rubik khi mở trang và làm bản dự phòng khi WebGL không khả dụng. Three.js tải ở lần tương tác đầu tiên để dựng vật liệu bạc, phản chiếu và bóng đổ; dừng dựng hình khi khối nằm ngoài màn hình. CSS cũng điều khiển hiệu ứng mở đầu và parallax. Motion cũng chạy hiệu ứng cuộn và đếm số liệu; bộ lọc dùng Web Animations API.

## Cấu trúc thư mục

```text
.
├── assets/
│   ├── puzzle-collection-800.webp
│   ├── puzzle-collection-1200.webp
│   └── puzzle-collection.webp
├── index.html
├── script.js
├── puzzle.jsx
├── mirror-scene.jsx
├── mirror-solver.js
├── cfop-solver.js
├── page-motion.js
├── package.json
├── vercel.json
├── styles.css
├── .gitignore
└── README.md
```

## Chạy local

Dùng Node.js 22.12 trở lên.

```bash
npm ci
npm run dev
```

Mở [localhost:5173](http://localhost:5173). Dùng `npm run build` để tạo bản production trong `dist/`.

## Deploy

Website đang được deploy trên Vercel. Mỗi lần push lên branch `main`, Vercel sẽ tự deploy lại.

Quy trình cập nhật:

```bash
git add .
git commit -m "Update portfolio"
git push
```

## Nội dung chính

- Hero section với tên, mô tả ngắn và thông tin nổi bật
- Metrics từ CV: TOEIC, GPA, hackathon
- Danh sách dự án có bộ lọc
- Technical skills
- Education & achievements
- Contact section với email, phone, GitHub và LinkedIn

## Liên hệ

- Email: [dnphuc04@gmail.com](mailto:dnphuc04@gmail.com)
- GitHub: [github.com/dnphuc04](https://github.com/dnphuc04)
- LinkedIn: [linkedin.com/in/phuc-dong](https://linkedin.com/in/phuc-dong)
