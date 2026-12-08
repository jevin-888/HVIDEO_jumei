.%%HERESUFFIX%%container { min-height: 100vh; background: #f5f5f5; padding-bottom: calc(%%?30rpx?%% + env(safe-area-inset-bottom)); }
.%%HERESUFFIX%%service-info-card { display: flex; background: #fff; padding: %%?30rpx?%%; margin-bottom: %%?20rpx?%%; align-items: center; }
.%%HERESUFFIX%%service-thumb { width: %%?160rpx?%%; height: %%?160rpx?%%; border-radius: %%?8rpx?%%; background: #f5f5f5; margin-right: %%?20rpx?%%; flex-shrink: 0; }
.%%HERESUFFIX%%service-content { flex: 1; display: flex; flex-direction: column; }
.%%HERESUFFIX%%service-name { font-size: %%?30rpx?%%; font-weight: bold; color: #333; margin-bottom: %%?12rpx?%%; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.%%HERESUFFIX%%service-price { font-size: %%?32rpx?%%; font-weight: bold; color: #ff6b35; }
.%%HERESUFFIX%%form-section { background: #fff; padding: %%?30rpx?%%; margin-bottom: %%?20rpx?%%; }
.%%HERESUFFIX%%section-title { font-size: %%?32rpx?%%; font-weight: bold; color: #333; margin-bottom: %%?30rpx?%%; padding-bottom: %%?16rpx?%%; border-bottom: %%?1rpx?%% solid #f0f0f0; }
.%%HERESUFFIX%%form-item { margin-bottom: %%?30rpx?%%; }
.%%HERESUFFIX%%form-label { display: block; font-size: %%?28rpx?%%; color: #333; margin-bottom: %%?16rpx?%%; }
.%%HERESUFFIX%%form-input { width: 100%; height: %%?88rpx?%%; padding: 0 %%?30rpx?%%; background: #f5f5f5; border-radius: %%?8rpx?%%; font-size: %%?28rpx?%%; color: #333; box-sizing: border-box; }
.%%HERESUFFIX%%form-input::placeholder { color: #999; }
.%%HERESUFFIX%%service-description { white-space: pre-wrap; word-break: break-all; margin-top: %%?10rpx?%%; color: #888; font-size: %%?24rpx?%%; line-height: 1.4; }
.%%HERESUFFIX%%form-textarea { width: 100%; min-height: %%?150rpx?%%; padding: %%?24rpx?%% %%?30rpx?%%; box-sizing: border-box; background: #f5f5f5; border-radius: %%?8rpx?%%; font-size: %%?28rpx?%%; color: #333; }
.%%HERESUFFIX%%location-box, .%%HERESUFFIX%%time-box { display: flex; align-items: center; justify-content: space-between; height: %%?88rpx?%%; padding: 0 %%?30rpx?%%; background: #f5f5f5; border-radius: %%?8rpx?%%; }
.%%HERESUFFIX%%location-text, .%%HERESUFFIX%%time-text { flex: 1; font-size: %%?28rpx?%%; color: #333; }
.%%HERESUFFIX%%location-text.%%HERESUFFIX%%placeholder, .%%HERESUFFIX%%time-text.%%HERESUFFIX%%placeholder { color: #999; }
.%%HERESUFFIX%%location-icon, .%%HERESUFFIX%%time-icon { font-size: %%?32rpx?%%; margin-left: %%?16rpx?%%; }
.%%HERESUFFIX%%image-upload { display: flex; align-items: center; gap: %%?16rpx?%%; }
.%%HERESUFFIX%%upload-btn { width: %%?160rpx?%%; height: %%?160rpx?%%; display: flex; flex-direction: column; align-items: center; justify-content: center; background: #f5f5f5; border-radius: %%?8rpx?%%; border: %%?2rpx?%% dashed #d9d9d9; }
.%%HERESUFFIX%%upload-icon { font-size: %%?48rpx?%%; color: #999; margin-bottom: %%?8rpx?%%; }
.%%HERESUFFIX%%upload-text { font-size: %%?24rpx?%%; color: #999; }
.%%HERESUFFIX%%image-list { display: flex; gap: %%?16rpx?%%; flex-wrap: wrap; }
.%%HERESUFFIX%%image-item { position: relative; width: %%?160rpx?%%; height: %%?160rpx?%%; }
.%%HERESUFFIX%%image-thumb { width: 100%; height: 100%; border-radius: %%?8rpx?%%; background: #f5f5f5; }
.%%HERESUFFIX%%image-delete { position: absolute; top: %%?-8rpx?%%; right: %%?-8rpx?%%; width: %%?40rpx?%%; height: %%?40rpx?%%; line-height: %%?36rpx?%%; text-align: center; background: rgba(0, 0, 0, 0.6); color: #fff; font-size: %%?32rpx?%%; border-radius: 50%; border: %%?2rpx?%% solid #fff; }
.%%HERESUFFIX%%form-tip { display: block; font-size: %%?24rpx?%%; color: #999; margin-top: %%?12rpx?%%; }
.%%HERESUFFIX%%submit-section { padding: 0 %%?30rpx?%%; }
.%%HERESUFFIX%%submit-btn { width: 100%; height: %%?88rpx?%%; background: linear-gradient(135deg, #ff6b35 0%, #ff8c61 100%); color: #fff; font-size: %%?32rpx?%%; font-weight: 500; border-radius: %%?44rpx?%%; border: none; padding: 0 %%?20rpx?%%; white-space: nowrap; display: flex; align-items: center; justify-content: center; }
.%%HERESUFFIX%%submit-btn wx-text { margin: 0 !important; display: flex; align-items: center; gap: %%?8rpx?%%; }
.%%HERESUFFIX%%submit-btn::after { border: none; }
.%%HERESUFFIX%%submit-btn[disabled] { background: #e0e0e0; color: #999; }
.%%HERESUFFIX%%notice-consent { display: flex; flex-wrap: wrap; align-items: center; margin-bottom: %%?24rpx?%%; font-size: %%?26rpx?%%; line-height: 1.8; }
.%%HERESUFFIX%%notice-open { height: 100vh; overflow: hidden; }
.%%HERESUFFIX%%notice-check { display: flex; align-items: center; }
.%%HERESUFFIX%%notice-link { color: #d94713; text-decoration: underline; }
.%%HERESUFFIX%%notice-required { color: #d94713; }
.%%HERESUFFIX%%notice-overlay { position: fixed; inset: 0; z-index: 1100; background: rgba(0,0,0,.55); display: flex; align-items: center; justify-content: center; padding: %%?30rpx?%%; box-sizing: border-box; }
.%%HERESUFFIX%%notice-panel { width: 100%; max-height: 85vh; background: white; border-radius: %%?24rpx?%%; padding: %%?28rpx?%%; box-sizing: border-box; display: flex; flex-direction: column; }
.%%HERESUFFIX%%notice-title { text-align: center; font-size: %%?34rpx?%%; font-weight: bold; margin-bottom: %%?20rpx?%%; }
.%%HERESUFFIX%%notice-content { height: 55vh; min-height: 0; }
.%%HERESUFFIX%%notice-paragraph { display: block; font-size: %%?28rpx?%%; line-height: 1.8; white-space: pre-wrap; word-break: break-all; margin-bottom: %%?20rpx?%%; }
.%%HERESUFFIX%%notice-emphasis { color: #c62828; font-weight: bold; }
.%%HERESUFFIX%%notice-actions { display: flex; margin-top: %%?24rpx?%%; gap: %%?20rpx?%%; }
.%%HERESUFFIX%%notice-actions wx-button { flex: 1; margin: 0; font-size: %%?28rpx?%%; }
.%%HERESUFFIX%%notice-accept { background: #ff6b35; color: white; }
.%%HERESUFFIX%%notice-decline { background: #f5f5f5; color: #333; }
