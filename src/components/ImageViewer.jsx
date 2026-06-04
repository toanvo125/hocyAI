import React from 'react';

export default function ImageViewer({ imageDataUrl, loading, error }) {
  if (loading) {
    return (
      <div className="image-viewer">
        <div className="spinner-wrap">
          <div className="spinner" />
          <span>Đang mô phỏng X-quang...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="image-viewer" style={{ flexDirection: 'column', padding: 16 }}>
        <div className="image-error">
          <strong>Lỗi:</strong> {error}
        </div>
        <div className="image-placeholder" style={{ marginTop: 16 }}>
          <span className="placeholder-icon">⚠️</span>
          <p>Không thể tạo ảnh X-quang.<br />Kiểm tra Python và thư viện đã cài đặt.</p>
        </div>
      </div>
    );
  }

  if (!imageDataUrl) {
    return (
      <div className="image-viewer">
        <div className="image-placeholder">
          <span className="placeholder-icon">🩻</span>
          <p>Chọn tư thế và thông số,<br />sau đó nhấn <strong>"Chụp X-quang"</strong></p>
        </div>
      </div>
    );
  }

  return (
    <div className="image-viewer" style={{ background: '#111' }}>
      <img
        src={imageDataUrl}
        alt="Ảnh X-quang mô phỏng"
        className="xray-image"
      />
    </div>
  );
}
