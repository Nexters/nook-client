import ExpoModulesCore
import ObjectiveC
import UIKit
import WebKit

public final class NookWebViewKeyboardModule: Module {
  public func definition() -> ModuleDefinition {
    Name("NookWebViewKeyboard")
    OnCreate {
      WKContentViewAccessoryBarRemover.installOnce()
      WKWebViewKeyboardScrollRemover.installOnce()
    }
  }
}

/**
 * WKWebView 안에서 `<input>`에 포커스가 가면 iOS 가 키보드 위에 자동으로 붙이는
 * "이전/다음/완료" 액세서리 바를 없앤다. 이 바는 페이지 콘텐츠가 아니라 WebKit 내부
 * 뷰(`WKContentView`)가 그리는 OS 크롬이라, 웹 쪽(CSS·JS)에서는 지울 방법이 없다 —
 * 우리 앱(WKWebView 셸) 안에서만 이 스위즐링으로 없앨 수 있다.
 *
 * `WKContentView` 는 비공개 클래스라 컴파일 타임에 타입으로 참조할 수 없어 런타임에
 * 클래스 이름으로 찾는다. iOS 메이저 업데이트로 WebKit 내부 구조가 바뀌어 클래스나
 * getter 를 못 찾으면 조용히 아무 일도 하지 않는다(원래 동작인 "바가 보임"으로
 * 남을 뿐 크래시하지 않는다).
 */
enum WKContentViewAccessoryBarRemover {
  private static var didInstall = false

  static func installOnce() {
    guard !didInstall else { return }
    didInstall = true

    guard let contentViewClass = NSClassFromString("WKContentView"),
      let method = class_getInstanceMethod(
        contentViewClass,
        #selector(getter: UIResponder.inputAccessoryView)
      )
    else { return }

    let removeAccessoryView: @convention(block) (AnyObject) -> UIView? = { _ in nil }
    method_setImplementation(method, imp_implementationWithBlock(removeAccessoryView))
  }
}

/**
 * iOS WKWebView 는 키보드가 떠도 자기 높이를 줄이지 않고, 포커스된 입력이 보이게 페이지
 * 전체를 위로 민다 — 화면에 고정된(`fixed`) 헤더까지 같이 밀려 다이내믹 아일랜드 뒤로
 * 숨는다. 웹은 밀린 "뒤에야" 알 수 있어 되돌리는 순간 출렁임이 남는다.
 *
 * 그래서 WKWebView 가 키보드 알림을 아예 받지 않게 끊는다. 높이는 App.tsx 가 키보드만큼
 * 줄여 주므로(KeyboardAvoidingView) Android WebView 와 같은 동작이 된다 — 웹은 이미 그
 * 동작(뷰포트가 줄어듦)을 전제로 짜여 있다.
 *
 * WKWebView 는 초기화 때 자기 자신을 옵저버로 등록하므로 창에 붙는 시점에 떼어낸다.
 * 공개 API(NotificationCenter)만 쓰고, 동작이 바뀌어도 원래 동작(밀림)으로 남을 뿐이다.
 */
enum WKWebViewKeyboardScrollRemover {
  private static var didInstall = false

  static func installOnce() {
    guard !didInstall else { return }
    didInstall = true

    let cls: AnyClass = WKWebView.self
    let original = #selector(UIView.didMoveToWindow)
    let swizzled = #selector(WKWebView.nook_didMoveToWindow)
    guard let swizzledMethod = class_getInstanceMethod(cls, swizzled) else { return }

    // WKWebView 가 didMoveToWindow 를 직접 갖고 있지 않으면 먼저 붙여서 UIView 전체가
    // 바뀌지 않게 한다.
    if class_addMethod(
      cls, original, method_getImplementation(swizzledMethod), method_getTypeEncoding(swizzledMethod))
    {
      if let superMethod = class_getInstanceMethod(class_getSuperclass(cls), original) {
        class_replaceMethod(
          cls, swizzled, method_getImplementation(superMethod), method_getTypeEncoding(superMethod))
      }
    } else if let originalMethod = class_getInstanceMethod(cls, original) {
      method_exchangeImplementations(originalMethod, swizzledMethod)
    }
  }
}

extension WKWebView {
  @objc fileprivate func nook_didMoveToWindow() {
    nook_didMoveToWindow()  // 교체됐으므로 원래 구현을 부른다.
    let center = NotificationCenter.default
    for name in [
      UIResponder.keyboardWillShowNotification,
      UIResponder.keyboardDidShowNotification,
      UIResponder.keyboardWillHideNotification,
      UIResponder.keyboardDidHideNotification,
      UIResponder.keyboardWillChangeFrameNotification,
      UIResponder.keyboardDidChangeFrameNotification,
    ] {
      center.removeObserver(self, name: name, object: nil)
    }
  }
}
