// === Paper-to-Video Generator ===

const state = {
  inputMethod: 'text',
  platform: 'douyin',
  style: 'popular',
  apiKey: ''
};

// Platform presets
const PLATFORM_PRESETS = {
  douyin: { name: '抖音', maxDuration: '60秒', tone: '快节奏、吸引眼球、前3秒抓住注意力、用"你"直接对话', format: '竖屏 9:16' },
  xiaohongshu: { name: '小红书', maxDuration: '图文笔记', tone: '精致、实用、有情绪价值、"姐妹们"语气、知识干货', format: '图文 3:4' },
  bilibili: { name: 'B站', maxDuration: '3-5分钟', tone: '深度但不枯燥、适当玩梗、有逻辑层次、可加入弹幕互动', format: '横屏 16:9' },
  wechat: { name: '视频号', maxDuration: '60秒', tone: '正能量、有获得感、适合转发、标题要有传播力', format: '竖屏 9:16' },
  youtube: { name: 'YouTube', maxDuration: '5-10分钟', tone: '专业深度、章节分明、引用论文、适合长注意力', format: '横屏 16:9' }
};

const STYLE_PRESETS = {
  popular: { name: '爆款科普', instruction: '用通俗易懂的语言解释，加入"你知道吗？""颠覆认知！"等钩子' },
  academic: { name: '学术解读', instruction: '严谨解释方法论和发现，保持学术准确性的同时让它有趣' },
  story: { name: '故事讲述', instruction: '用讲故事的方式展开，从研究者视角讲述发现过程' },
  debate: { name: '观点冲突', instruction: '对比不同观点，制造冲突感，"一方说...但另一方面..."' },
  tutorial: { name: '教学演示', instruction: '逐步解释，像老师上课，每步有清晰逻辑' }
};

// Tab switching
document.querySelectorAll('.method-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.method-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    state.inputMethod = tab.dataset.method;
    document.querySelectorAll('.input-area').forEach(a => a.style.display = 'none');
    document.getElementById(`input-${state.inputMethod}`).style.display = 'block';
  });
});

// Platform buttons
document.querySelectorAll('.platform-btn').forEach(btn => {
  btn.addEventListener('click', function() {
    const group = this.parentElement;
    group.querySelectorAll('.platform-btn').forEach(b => b.classList.remove('active'));
    this.classList.add('active');
    if (this.dataset.platform) state.platform = this.dataset.platform;
    if (this.dataset.style) state.style = this.dataset.style;
  });
});

// Generate
document.getElementById('generate-btn').addEventListener('click', async () => {
  const title = document.getElementById('paper-title').value.trim();
  const content = document.getElementById('paper-content').value.trim();
  
  if (!title && !content) {
    alert('请至少输入论文标题');
    return;
  }

  const apiKey = state.apiKey || prompt('请输入你的 DeepSeek API Key：');
  if (!apiKey) return;
  state.apiKey = apiKey;

  const btn = document.getElementById('generate-btn');
  const genText = document.getElementById('gen-text');
  const genSpinner = document.getElementById('gen-spinner');
  btn.disabled = true;
  genText.style.display = 'none';
  genSpinner.style.display = 'inline';

  const results = document.getElementById('results');
  results.style.display = 'block';
  results.innerHTML = '<div style="text-align:center;padding:40px;"><div class="spinner"></div><p style="margin-top:12px;color:var(--text-muted);">AI 正在分析论文并生成短视频脚本...</p></div>';

  const platform = PLATFORM_PRESETS[state.platform];
  const style = STYLE_PRESETS[state.style];

  const prompt = `你是一个专业的短视频内容策划师，擅长将学术论文转化为爆款短视频。

论文标题：${title}
论文内容：${content || '（仅标题，请基于你的知识补充）'}

目标平台：${platform.name}
平台要求：最长${platform.maxDuration}，${platform.format}
内容风格：${style.name} — ${style.instruction}
平台调性：${platform.tone}

请生成完整短视频脚本。用中文回复，格式为 JSON：

{
  "hook": "前3秒吸引注意力的开场白（中文）",
  "one_line_summary": "一句话总结（中文，适合做标题）",
  "segments": [
    {
      "time": "00:00-00:15",
      "narration": "口播文案（中文）",
      "visual": "画面建议：显示什么文字/图表/动画",
      "caption": "字幕文字（中文）",
      "tips": "拍摄/剪辑技巧"
    }
  ],
  "hashtags": ["标签1", "标签2", "标签3"],
  "bgm_suggestion": "推荐背景音乐风格",
  "cover_text": "封面文字建议"
}

关键要求：
- hook 要有冲击力，让人忍不住继续看
- 控制视频总时长在平台限制内
- 口播文案要口语化、有节奏感
- 平衡专业性和趣味性
- 每个 segment 不要太长`;

  try {
    const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7,
        max_tokens: 4000
      })
    });

    const data = await response.json();
    const content_resp = data.choices[0].message.content;
    
    let result;
    try {
      const jsonMatch = content_resp.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, content_resp];
      result = JSON.parse(jsonMatch[1].trim());
    } catch (e) {
      results.innerHTML = `<div class="result-card"><h3>生成结果</h3><pre>${escapeHtml(content_resp)}</pre></div>`;
      resetButton();
      return;
    }

    // Build beautiful results display
    let html = '';
    
    // One-line summary + hook
    html += `<div class="result-card" style="border-color:var(--accent);background:rgba(244,63,94,0.05);">
      <h3>🎯 一句话总结</h3>
      <p style="font-size:1.1rem;font-weight:500;">${result.one_line_summary || ''}</p>
      <h3 style="margin-top:16px;">⚡ 开头 Hook</h3>
      <p style="font-size:1rem;color:var(--accent-light);">"${result.hook || ''}"</p>
    </div>`;

    // Cover
    if (result.cover_text) {
      html += `<div class="result-card">
        <h3>🖼️ 封面建议</h3>
        <p>${result.cover_text}</p>
      </div>`;
    }

    // Segments / Storyboard
    html += `<div class="result-card">
      <h3>🎬 分镜脚本 <button class="copy-btn" onclick="copyScript()">📋 复制全部</button></h3>
      <div id="full-script">`;
    
    if (result.segments) {
      result.segments.forEach(seg => {
        html += `<div class="script-segment">
          <div class="script-time">⏱ ${seg.time || ''}</div>
          <div class="script-narration">🗣 ${seg.narration || ''}</div>
          <div class="script-visual">🎨 画面：${seg.visual || ''}</div>
          <div class="script-visual">📝 字幕：${seg.caption || ''}</div>
          ${seg.tips ? `<div class="script-visual">💡 技巧：${seg.tips}</div>` : ''}
        </div>`;
      });
    }
    
    html += `</div></div>`;

    // Hashtags
    if (result.hashtags) {
      html += `<div class="result-card">
        <h3>🏷️ 推荐标签</h3>
        <p>${result.hashtags.map(t => '#' + t).join('  ')}</p>
      </div>`;
    }

    // BGM
    if (result.bgm_suggestion) {
      html += `<div class="result-card">
        <h3>🎵 BGM 建议</h3>
        <p>${result.bgm_suggestion}</p>
      </div>`;
    }

    results.innerHTML = html;
    results.scrollIntoView({ behavior: 'smooth' });

    // Store full script for copy
    window._fullScriptData = result;

  } catch (error) {
    results.innerHTML = `<div class="result-card"><h3>❌ 生成失败</h3><p>${error.message}</p></div>`;
  }

  resetButton();
});

function resetButton() {
  document.getElementById('gen-text').style.display = 'inline';
  document.getElementById('gen-spinner').style.display = 'none';
  document.getElementById('generate-btn').disabled = false;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function copyScript() {
  if (!window._fullScriptData) return;
  let text = '【论文短视频脚本】\n\n';
  text += '🎯 ' + (window._fullScriptData.one_line_summary || '') + '\n\n';
  text += '⚡ Hook: ' + (window._fullScriptData.hook || '') + '\n\n';
  text += '🎬 分镜脚本：\n\n';
  if (window._fullScriptData.segments) {
    window._fullScriptData.segments.forEach(seg => {
      text += `[${seg.time}] ${seg.narration}\n`;
      text += `  画面：${seg.visual}\n`;
      text += `  字幕：${seg.caption}\n\n`;
    });
  }
  if (window._fullScriptData.hashtags) {
    text += '标签：' + window._fullScriptData.hashtags.map(t => '#' + t).join(' ') + '\n';
  }
  
  navigator.clipboard.writeText(text).then(() => {
    alert('✅ 脚本已复制到剪贴板！');
  }).catch(() => {
    alert('复制失败，请手动选择复制');
  });
}
