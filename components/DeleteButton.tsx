import React, { useState, useEffect } from 'react';
import { Trash2, AlertCircle } from 'lucide-react';

interface DeleteButtonProps {
  onDelete: () => void;
  label?: string; // Texto opcional para acessibilidade ou tooltip
}

const DeleteButton: React.FC<DeleteButtonProps> = ({ onDelete, label = "Excluir" }) => {
  const [isConfirming, setIsConfirming] = useState(false);

  useEffect(() => {
    let timer: number;
    if (isConfirming) {
      // Reseta automaticamente após 3 segundos se não confirmar
      timer = window.setTimeout(() => setIsConfirming(false), 3000);
    }
    return () => clearTimeout(timer);
  }, [isConfirming]);

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation(); // Garante que não abra cards/detalhes ao clicar

    if (isConfirming) {
      onDelete();
      setIsConfirming(false);
    } else {
      setIsConfirming(true);
    }
  };

  const handleMouseLeave = () => {
    // Opcional: Reseta se o mouse sair de cima para evitar cliques acidentais depois
    if (isConfirming) {
       setIsConfirming(false);
    }
  };

  if (isConfirming) {
    return (
      <button
        type="button"
        onClick={handleClick}
        className="bg-red-600 hover:bg-red-700 text-white text-xs font-bold px-3 py-2 rounded-lg transition-all animate-in zoom-in duration-200 flex items-center gap-1 shadow-md z-50 relative"
        title="Clique novamente para confirmar"
      >
        <AlertCircle size={14} />
        <span>Confirmar?</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="text-red-500 hover:text-red-700 hover:bg-red-50 p-2 rounded-lg transition-colors flex items-center gap-1"
      title={label}
    >
      <Trash2 size={16} />
      <span className="sr-only">{label}</span>
    </button>
  );
};

export default DeleteButton;