# Phuc Portfolio

Portfolio cá nhân của **Phuc Dong Ngoc**, xây dựng bằng HTML, CSS và JavaScript thuần.

Live site: [phuc-portfolio-teal.vercel.app](https://phuc-portfolio-teal.vercel.app)

## Giới thiệu

Trang portfolio này được tạo để giới thiệu hồ sơ, kỹ năng kỹ thuật, dự án nổi bật và thông tin liên hệ của Phuc. Nội dung được bám sát CV, tập trung vào:

- [HUMG Study Guide](https://github.com/dnphuc04/humg-study-guide), đồ án tốt nghiệp hỗ trợ theo dõi kết quả học tập, tính CPA mục tiêu, nhập bảng điểm Excel và lập thời khóa biểu với Java, Spring Boot và MySQL
- NLP chatbot tiếng Việt với Scikit-learn, Pyvi và Streamlit
- AI-assisted product prototype với Next.js, FastAPI, OpenAI Vision và Docker
- Kinh nghiệm IT Support thực tế với Windows, WinPE, phần cứng, mạng cơ bản và hỗ trợ người dùng từ xa

## Công nghệ

Dự án cố ý dùng công nghệ cơ bản để dễ đọc và dễ chỉnh sửa:

- HTML
- CSS
- JavaScript

Không cần framework, bundler hoặc bước build.

## Cấu trúc thư mục

```text
.
├── assets/
│   └── hero-visual.png
├── index.html
├── script.js
├── styles.css
├── .gitignore
└── README.md
```

## Chạy local

Cách đơn giản nhất là mở trực tiếp file `index.html` trong trình duyệt.

Nếu muốn chạy bằng local server, có thể dùng một trong các cách sau:

```bash
npx serve .
```

Hoặc nếu máy có Python:

```bash
python -m http.server 5500
```

Sau đó mở:

```text
http://localhost:5500
```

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
- Metrics từ CV: TOEIC, CPA, hackathon
- Danh sách dự án có bộ lọc
- Technical skills
- Education & achievements
- Contact section với email, phone, GitHub và LinkedIn

## Liên hệ

- Email: [dnphuc04@gmail.com](mailto:dnphuc04@gmail.com)
- GitHub: [github.com/dnphuc04](https://github.com/dnphuc04)
- LinkedIn: [linkedin.com/in/phuc-dong](https://linkedin.com/in/phuc-dong)
