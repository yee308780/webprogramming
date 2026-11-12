"""개발용 로컬 서버.

브라우저가 CSS·JS 를 캐시해 두면 코드를 고쳐도 예전 파일이 그대로 실행되어
없는 요소를 찾다가 스크립트가 멈추는 일이 생긴다.
그래서 캐시를 쓰지 않도록 응답 헤더를 붙여 준다.

    python3 serve.py          # http://127.0.0.1:8777
"""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

PORT = 8777


class NoCacheHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()

    def send_header(self, keyword, value):
        # 기본 핸들러가 붙이는 Last-Modified 를 빼서 304 응답을 막는다
        if keyword == "Last-Modified":
            return
        super().send_header(keyword, value)


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", PORT), NoCacheHandler)
    print(f"http://127.0.0.1:{PORT} (캐시 사용 안 함)")
    server.serve_forever()
