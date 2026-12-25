import SwiftUI
import Capacitor

/// Pantalla completa: sin barra de estado, y los gestos del borde piden dos pasadas para no salir del juego sin querer.
class PantallaJuego: CAPBridgeViewController {
    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { false }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all }

    override func viewWillAppear(_ animated: Bool) {
        super.viewWillAppear(animated)
        UIApplication.shared.isIdleTimerDisabled = true
    }
}

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        PantallaJuego()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}
